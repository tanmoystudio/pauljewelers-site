/* Paul Jewelers: a solitaire diamond ring drawn live with WebGL.
   One fragment shader ray-marches the ring: a round brilliant diamond (facets at ideal-cut angles),
   six gold claws and a gold band. Light refracts through the stone, bounces inside it, and splits
   into colour on the way out. No library needed.

   Use:  var r = PJRing.create(canvas);  r.set({ yaw, pitch, dist, focus, band, claws, fire, tint });
   Returns null when WebGL isn't available, so the page can show a photo instead. */
(function () {
  'use strict';

  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uYaw,uPitch,uDist,uFocus,uBand,uClaws,uFire,uTime,uSpin,uPair;uniform vec3 uBg,uMetal;',
    'const float PI=3.14159265;',
    /* stone: girdle radius .42, table 56%, crown 34.5 deg, pavilion 40.8 deg; sits on the band at y=1.36 */
    'const float RG=.42;const float RT=.235;const float GT=.012;',
    'const vec3 DC=vec3(0.,1.36,0.);',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float facets(vec3 p,float n,float off,float ang,float r0,float y0,float up){',
    '  float a=atan(p.z,p.x)+off;float w=2.*PI/n;a=mod(a+w*.5,w)-w*.5;',
    '  float x=length(p.xz)*cos(a);float s=sin(ang),c=cos(ang);',
    '  return x*s+up*p.y*c-(r0*s+up*y0*c);}',
    'float stone(vec3 p){if(uPair>.5)p.x=abs(p.x)-.62;',
    '  p-=DC;p.xz=rot(uSpin)*p.xz;',
    '  float hc=(RG-RT)*tan(radians(34.5))+GT;',
    '  float d=length(p.xz)-RG;',
    '  d=max(d,p.y-hc);',
    '  d=max(d,facets(p,8.,0.,radians(34.5),RG,GT,1.));',
    '  d=max(d,facets(p,16.,PI/16.,radians(41.),RG,GT,1.));',
    '  d=max(d,facets(p,8.,PI/8.,radians(23.),RT*1.12,hc,1.));',
    '  d=max(d,facets(p,8.,0.,radians(40.8),RG,-GT,-1.));',
    '  d=max(d,facets(p,16.,PI/16.,radians(42.),RG,-GT,-1.));',
    '  return d;}',
    'float capsule(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}',
    'float metal(vec3 p){if(uPair>.5)p.x=abs(p.x)-.62;',
    /* band: a rounded rectangle swept round a circle of radius 1, drawn on from the top as uBand goes 0..1 */
    '  vec2 q=vec2(length(p.xy)-1.,p.z);vec2 b=vec2(.055,.13);vec2 e=abs(q)-b+.035;',
    '  float band=length(max(e,0.))+min(max(e.x,e.y),0.)-.035;',
    '  float th=abs(atan(p.x,p.y));float lim=uBand*PI*1.001;',
    '  band=max(band,(th-lim)*length(p.xy));',
    '  if(uBand<.002)band=1e3;',
    /* head: a small collar under the stone, then six claws */
    '  float d=band;',
    '  float k=uClaws;',
    '  if(k>.002){',
    '    vec3 h=p-vec3(0.,1.08,0.);float collar=max(abs(length(h.xz)-.16)-.025,abs(h.y)-.03);',
    '    collar=max(collar,(1.-k)*.5-.001+0.*h.y);if(k<.2)collar=1e3;',
    '    d=min(d,collar);',
    '    vec3 ps=p-DC;ps.xz=rot(uSpin)*ps.xz;',
    '    float a=atan(ps.z,ps.x);float w=PI/3.;a=mod(a+w*.5,w)-w*.5;vec3 pp=vec3(length(ps.xz)*cos(a),ps.y,length(ps.xz)*sin(a));',
    '    vec3 A=vec3(.14,-.31,0.);vec3 B=vec3(RG*1.01,.0,0.);vec3 C=vec3(RG*.86,.075,0.);',
    '    vec3 tip=mix(A,C,smoothstep(.45,1.,k));vec3 mid=mix(A,B,smoothstep(0.,.6,k));',
    '    float cl=min(capsule(pp,A,mid,.026),capsule(pp,mid,tip,.024));',
    '    d=min(d,cl);',
    '    if(uPair>.5){d=min(d,capsule(p,vec3(0.,1.07,0.),vec3(0.,.44,0.),.02));vec3 bk=p-vec3(0.,.58,0.);d=min(d,max(length(bk.xz)-.12,abs(bk.y)-.02)-.012);}',
    '  }',
    '  return d;}',
    'vec2 map(vec3 p){float m=metal(p);float s=stone(p);return s<m?vec2(s,2.):vec2(m,1.);}',
    'vec3 nrm(vec3 p){vec2 e=vec2(.0007,0.);float d=map(p).x;return normalize(vec3(map(p+e.xyy).x-d,map(p+e.yxy).x-d,map(p+e.yyx).x-d));}',
    'vec3 nrmS2(vec3 p){vec2 e=vec2(.009,0.);float d=stone(p);return normalize(vec3(stone(p+e.xyy)-d,stone(p+e.yxy)-d,stone(p+e.yyx)-d));}',
    'vec3 nrmS(vec3 p){vec2 e=vec2(.0007,0.);float d=stone(p);return normalize(vec3(stone(p+e.xyy)-d,stone(p+e.yxy)-d,stone(p+e.yyx)-d));}',
    /* studio: dark room, long soft boxes above and to the sides, a warm card low on one side */
    'float box(vec3 d,vec3 c,vec2 s,float soft){vec3 z=normalize(c);vec3 x=normalize(cross(vec3(0.,1.,.001),z));vec3 y=cross(z,x);float t=dot(d,z);if(t<=0.)return 0.;vec2 uv=vec2(dot(d,x),dot(d,y))/t;vec2 q=abs(uv)-s;return 1.-smoothstep(0.,soft,max(q.x,q.y));}',
    'vec3 uCam;float uDetail;','vec3 env(vec3 d){',
    '  float az=atan(d.z,d.x);float up=smoothstep(-.35,1.,d.y);',
    '  vec3 c=uBg*.8+vec3(.3,.29,.32)*up*(1.-.85*uDetail);',
    /* alternating light and dark panels around the room: this is what makes facets flash as it turns */
    '  vec2 g=vec2(az*34./(2.*PI),d.y*17.);vec2 id=floor(g);vec2 fq=fract(g)-.5;',
    '  float hs=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);',
    '  float pan=uDetail*step(.58,hs)*(1.-smoothstep(.2,.23,max(abs(fq.x),abs(fq.y))))*(6.+16.*hs)*smoothstep(-.6,.05,d.y)*(1.-smoothstep(.72,.82,d.y));',
    '  c+=uDetail*vec3(.09,.1,.13)*(.4+.6*up);',
    '  c+=vec3(1.,.99,.98)*pan;',
    '  float sb=mix(1.,.22,uDetail);',
    '  c+=vec3(6.,5.9,5.8)*box(d,vec3(0.,1.,.25),vec2(1.6,.3*sb),.08*sb);',
    '  c+=uDetail*vec3(7.)*box(d,vec3(.3,1.,-.4),vec2(1.4,.035),.01);',
    '  c+=vec3(3.6,3.65,3.8)*box(d,vec3(-1.,.35,.4),vec2(.2*sb,.9),.05*sb);',
    '  c+=vec3(3.4,3.4,3.5)*box(d,vec3(1.,.3,-.2),vec2(.18*sb,.8),.05*sb);',
    '  c+=vec3(1.8,1.4,1.05)*box(d,vec3(.5,-.4,1.),vec2(.6,.14),.12);',
    /* a ring of small spot lights for sparkle */
    '  float w=2.*PI/22.;float aa=mod(az+w*.5,w)-w*.5;',
    '  c+=vec3(9.)*smoothstep(.045,.02,length(vec2(aa,d.y-.42)));',
    '  c+=vec3(7.)*smoothstep(.04,.015,length(vec2(mod(az+w*.25,w)-w*.5,d.y+.05)));',
    '  float rc=dot(d,uCam);c+=vec3(3.6)*smoothstep(.62,.7,rc)*(.15+.85*step(.45,fract(atan(dot(d,cross(uCam,vec3(0.,1.,0.))),dot(d,cross(uCam,cross(uCam,vec3(0.,1.,0.)))))*8./(2.*PI))))*(1.-.6*smoothstep(.96,.995,rc));','  return c;}',
    'float fres(float c,float f0){return f0+(1.-f0)*pow(1.-c,5.);}',
    'vec3 refr(vec3 i,vec3 n,float eta,out bool tir){float k=1.-eta*eta*(1.-dot(n,i)*dot(n,i));tir=k<0.;return tir?reflect(i,n):eta*i-(eta*dot(n,i)+sqrt(max(k,0.)))*n;}',
    'vec3 shadeStone(vec3 p,vec3 rd){uDetail=1.;',
    '  vec3 n=nrmS(p);float c=clamp(-dot(rd,n),0.,1.);float F=fres(c,.17);',
    '  vec3 col=env(reflect(rd,n))*F;',
    '  bool t;vec3 d=refr(rd,n,1./2.42,t);vec3 q=p-n*.004;float through=1.-F;vec3 acc=vec3(0.);vec3 m0=vec3(0.),m1=vec3(0.);',
    '  for(int b=0;b<4;b++){',
    '    float s=0.;for(int i=0;i<22;i++){float h=-stone(q+d*s);if(h<.001)break;s+=max(h,.006);if(s>1.2)break;}',
    '    q+=d*s;vec3 m=-nrmS(q);if(b==0)m0=m;if(b==1)m1=m;',
    '    vec3 ex=vec3(0.);bool tr,tg,tb;',
    '    float sp=.05*uFire+.022;',
    '    vec3 dr=refr(d,m,2.42-sp,tr),dg=refr(d,m,2.42,tg),db=refr(d,m,2.42+sp,tb);',
    '    if(!tg){float cc=clamp(dot(d,-m),0.,1.);float Fo=fres(cc,.17);',
    '      if(true)ex=vec3(tr?0.:env(dr).r,env(dg).g,tb?0.:env(db).b)*(1.-Fo);else ex=env(dg)*(1.-Fo);',
    '      acc+=ex*through;through*=Fo;}',
    '    d=reflect(d,m);q-=m*.003;',
    '  }',
    '  acc+=env(d)*through*.35;',
    '  float hh=fract(sin(dot(floor(m0*3.+.5)+floor(m1*3.+.5)*7.,vec3(12.9,78.2,37.7)))*43758.5);',
    '  acc+=vec3(.95,.97,1.)*step(.62,hh)*(.2+.7*hh)*(1.-F);',
    '  vec3 mr=m0;mr.xz=rot(-uSpin)*mr.xz;float arr=step(.5,fract(atan(mr.z,mr.x)*4./PI+.25));',
    '  acc+=vec3(1.,1.01,1.05)*arr*.55*(1.-F)*smoothstep(.3,.8,m0.y);',
    '  vec3 nb=nrmS2(p);float edge=smoothstep(.05,.16,length(n-nb))*.8;',
    '  vec3 o=col+acc*1.5+vec3(1.,1.02,1.08)*edge;float lu=dot(o,vec3(.3,.5,.2));return mix(o,vec3(lu),.3);}',
    'vec3 shadeMetal(vec3 p,vec3 rd){uDetail=.25;',
    '  vec3 n=nrm(p);vec3 r=reflect(rd,n);float c=clamp(-dot(rd,n),0.,1.);',
    '  vec3 F0=uMetal;vec3 F=F0+(1.-F0)*pow(1.-c,5.);',
    '  vec3 e=env(r)*.7+env(normalize(r+n*.18))*.3;',
    '  return e*F*.92+F0*.02;}',
    'vec3 stoneAA(vec3 ro,vec3 f,vec3 r,vec3 u,vec2 uv,vec3 p0,vec3 rd0){',
    '  vec3 acc=shadeStone(p0,rd0);float px=.5/uRes.y;',
    '  for(int k=0;k<3;k++){vec2 o=k==0?vec2(px,0.):k==1?vec2(0.,px):vec2(px,px);',
    '    vec3 rd=normalize(f*2.2+(uv.x+o.x)*r+(uv.y+o.y)*u);float t=0.;float hd=1.;',
    '    for(int i=0;i<40;i++){hd=stone(ro+rd*t);if(hd<.0006||t>20.)break;t+=hd*.95;}',
    '    acc+=hd<.01?shadeStone(ro+rd*t,rd):acc/float(k+1);}',
    '  return acc*.25;}',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
    '  vec3 ta=mix(vec3(0.,.42,0.),DC+vec3(0.,.05,0.),uFocus);',
    '  float yaw=uYaw,pit=uPitch;',
    '  vec3 ro=ta+uDist*vec3(cos(pit)*sin(yaw),sin(pit),cos(pit)*cos(yaw));',
    '  uCam=normalize(ro-ta);vec3 c0=uCam;'+
    '  vec3 f=normalize(ta-ro);vec3 r=normalize(cross(vec3(0.,1.,0.),f));if(abs(f.y)>.999)r=vec3(1.,0.,0.);vec3 u=cross(f,r);',
    '  vec3 rd=normalize(f*2.2+uv.x*r+uv.y*u);',
    '  vec3 oc=ro-vec3(0.,mix(.25,1.02,uPair),0.);float rad=mix(1.5,1.3,uPair);float bb=dot(oc,rd);float cc=dot(oc,oc)-rad*rad;float disc=bb*bb-cc;',
    '  if(disc<0.){gl_FragColor=vec4(0.);return;}',
    '  float t=max(0.,-bb-sqrt(disc));float tEnd=-bb+sqrt(disc);vec2 h=vec2(1e3,0.);',
    '  for(int i=0;i<90;i++){h=map(ro+rd*t);if(h.x<.0006||t>tEnd)break;t+=h.x*.9;}',
    '  if(t>tEnd)t=99.;',
    '  if(t>20.||h.x>.01){gl_FragColor=vec4(0.);return;}',
    '  vec3 p=ro+rd*t;vec3 col;if(h.y>1.5){col=stoneAA(ro,f,r,u,uv,p,rd);col=pow(col*.7,vec3(1.55))*1.85+vec3(.05,.058,.075);}else col=shadeMetal(p,rd);',
    '  col=col/(1.+col*.55);col=pow(col,vec3(.9));',
    '  gl_FragColor=vec4(col,1.);}'
  ].join('\n');

  function create(canvas, opts) {
    opts = opts || {};
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uRes', 'uYaw', 'uPitch', 'uDist', 'uFocus', 'uBand', 'uClaws', 'uFire', 'uTime', 'uSpin', 'uBg', 'uMetal', 'uPair'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    var state = { yaw: .6, pitch: .18, dist: 5.2, focus: 0, band: 1, claws: 1, fire: 0, spin: 0, bg: [0.02, 0.018, 0.022], metal: [1, .77, .36], pair: 0 };
    var scale = opts.scale || Math.min(window.devicePixelRatio || 1, 2), minScale = .4, dirty = true, w = 0, h = 0;

    function size() {
      var r = canvas.getBoundingClientRect();
      var nw = Math.max(2, Math.round(r.width * scale)), nh = Math.max(2, Math.round(r.height * scale));
      if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; gl.viewport(0, 0, w, h); dirty = true; }
    }
    function draw(time) {
      size();
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uYaw, state.yaw); gl.uniform1f(U.uPitch, state.pitch); gl.uniform1f(U.uDist, state.dist);
      gl.uniform1f(U.uFocus, state.focus); gl.uniform1f(U.uBand, state.band); gl.uniform1f(U.uClaws, state.claws);
      gl.uniform1f(U.uFire, state.fire); gl.uniform1f(U.uTime, time || 0); gl.uniform1f(U.uSpin, state.spin);
      gl.uniform3f(U.uBg, state.bg[0], state.bg[1], state.bg[2]);
      gl.uniform3f(U.uMetal, state.metal[0], state.metal[1], state.metal[2]);
      gl.uniform1f(U.uPair, state.pair);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dirty = false;
    }
    return {
      set: function (o) { for (var k in o) if (o.hasOwnProperty(k)) { var v = o[k], c = state[k];
        if (v && v.length ? (!c || v[0] !== c[0] || v[1] !== c[1] || v[2] !== c[2]) : c !== v) { state[k] = v && v.length ? v.slice() : v; dirty = true; } } },
      get: function () { return state; },
      dirty: function () { return dirty; },
      draw: draw,
      size: function () { dirty = true; size(); },
      /* drop the resolution on slow devices */
      slower: function () { if (scale > minScale) { scale = Math.max(minScale, scale * .8); dirty = true; return true; } return false; },
      gl: gl
    };
  }
  window.PJRing = { create: create };
})();
