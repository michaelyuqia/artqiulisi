// Each trained cloud is stored in Y-up studio coordinates. Metadata contains
// the calibrated camera centers (XYZ), heading and pitch for the capture.
function makeScans(canvas, routes, onReady) {
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true});
 if(!gl) throw Error('WebGL 2 required');
 const program=gl.createProgram();
 function shader(type,source,target=program) {
   const sh=gl.createShader(type); gl.shaderSource(sh,source);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(target,sh);
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float; precision highp int;
 layout(location=0) in uint idx;
 uniform highp sampler2D cloud;
 uniform mat3 view;
 uniform vec3 eye;
 uniform vec2 halfScreen;
 uniform float focal;
 out vec2 local;
 out vec4 paint;
 void main(){
  gl_Position=vec4(2.,2.,0.,1.);
  ivec2 address=ivec2(int(idx%512u)*3,int(idx/512u));
  vec4 center=texelFetch(cloud,address,0);
  vec3 p=view*(center.xyz-eye);
  if(p.z<.075)return;
  vec2 screen=focal*p.xy/p.z;
  if(any(greaterThan(abs(screen),halfScreen+vec2(520.))))return;
  vec4 a=texelFetch(cloud,address+ivec2(1,0),0);
  vec4 b=texelFetch(cloud,address+ivec2(2,0),0);
  mat3 V=mat3(a.xyz,vec3(a.y,a.w,b.x),vec3(a.z,b.xy));
  vec3 x=vec3(1.,0.,-p.x/p.z)*view*(focal/p.z);
  vec3 y=vec3(0.,1.,-p.y/p.z)*view*(focal/p.z);
  float xx=dot(x,V*x)+.25,yy=dot(y,V*y)+.25,xy=dot(x,V*y);
  float mid=(xx+yy)*.5,rad=length(vec2(xx-mid,xy));
  vec2 axis=abs(xy)<.000001?(xx>=yy?vec2(1,0):vec2(0,1)):normalize(vec2(xy,mid+rad-xx));
  vec2 spread=min(vec2(420.),sqrt(max(vec2(.18),vec2(mid+rad,mid-rad))));
  local=vec2((gl_VertexID&1)==0?-1.:1.,gl_VertexID<2?-1.:1.)*3.;
  vec2 off=mat2(axis,vec2(-axis.y,axis.x))*(local*spread);
  gl_Position=vec4((screen+off)/halfScreen,0.,1.);
  paint=vec4(mod(b.z,256.),floor(b.z/256.),b.w,center.w)/255.;
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 local;in vec4 paint;out vec4 color;
 void main(){float a=paint.a*exp(-.5*dot(local,local));if(a<.0039)discard;color=vec4(paint.rgb*a,a);}`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 // Composite into an intermediate target so translucency inside a capture
 // doesn't reveal a second set of walls from the approximate model.
 const pass=gl.createProgram(),layer=gl.createTexture(),framebuffer=gl.createFramebuffer();
 shader(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}`,pass);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;out vec4 color;
 uniform sampler2D source;
 vec3 straight(vec4 c){return c.rgb/max(c.a,.035);}
 void main(){
   vec2 d=1./vec2(textureSize(source,0));
   vec4 c=texture(source,uv);
   vec3 light=straight(c);
   vec3 blur=.25*(straight(texture(source,uv+vec2(d.x,0.)))+straight(texture(source,uv-vec2(d.x,0.)))+straight(texture(source,uv+vec2(0.,d.y)))+straight(texture(source,uv-vec2(0.,d.y))));
   float cover=smoothstep(.035,.27,c.a);
   vec3 tone=clamp(light+clamp(.42*(light-blur),-.045,.045),0.,1.);
   color=vec4(tone*cover,cover);
 }`,pass);
 gl.linkProgram(pass);if(!gl.getProgramParameter(pass,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pass));
 const uniform=n=>gl.getUniformLocation(program,n);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,0,0);gl.vertexAttribDivisor(0,1);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const bins=new Uint32Array(65536), R=new THREE.Matrix4(),q=new THREE.Quaternion();
 // Store symmetric world-space covariance once. Project it from the live camera.
 function decode(raw,route){
   const bytes=new Uint8Array(raw),pos=new Float32Array(raw),n=route.count,h=Math.ceil(n/512);
   if(bytes.length!==n*24)throw Error('Incomplete scan');
   const data=new Float32Array(512*h*12);
   for(let i=0;i<n;i++){
     const b=i*24,o=i*12,k=i*6;
     data[o]=pos[k];data[o+1]=pos[k+1];data[o+2]=pos[k+2];
     data[o+3]=bytes[b+23];data[o+10]=bytes[b+20]+256*bytes[b+21];data[o+11]=bytes[b+22];
     q.set(bytes[b+16]-128,bytes[b+17]-128,bytes[b+18]-128,bytes[b+19]-128).normalize();
     const m=R.makeRotationFromQuaternion(q).elements;
     for(let j=0;j<3;j++){
       const s=Math.exp(bytes[b+12+j]/8-24),x=m[4*j],y=m[4*j+1],z=m[4*j+2];
       data[o+4]+=s*x*x;data[o+5]+=s*x*y;data[o+6]+=s*x*z;
       data[o+7]+=s*y*y;data[o+8]+=s*y*z;data[o+9]+=s*z*z;
     }
   }
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,1536,h,0,gl.RGBA,gl.FLOAT,data);
   return {data,tex,n,keys:new Uint16Array(n),order:new Uint32Array(n),heading:[]};
 }
 function request(i){
   const route=routes[i];if(route.pending)return;
   route.pending=true;
   fetch('assets/'+route.file).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
     .then(raw=>{route.cloud=decode(raw,route);onReady()}).catch(()=>{route.failed=true;onReady()});
 }
 function render(i,camera,alpha){
   const route=routes[i];request(i);
   canvas.style.opacity=route.cloud?alpha:0;
   if(!route.cloud||!alpha)return;
   const {data,tex,n,keys,order,heading}=route.cloud;
   const ratio=Math.min(Math.max(1.28,devicePixelRatio),2048/innerWidth,1800/innerHeight);
   const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);
     gl.bindTexture(gl.TEXTURE_2D,layer);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
     for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   }
   gl.useProgram(program);gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,layer,0);
   gl.enable(gl.BLEND);
   const m=camera.matrixWorld.elements,eye=camera.position;
   const x=-m[8],y=-m[9],z=-m[10],bias=x*eye.x+y*eye.y+z*eye.z;
   // Sort back to front by camera depth. Translating alone preserves order.
   if(heading[0]!==x||heading[1]!==y||heading[2]!==z){
     bins.fill(0);
     for(let j=0,k=0;j<n;j++,k+=12){
       const d=data[k]*x+data[k+1]*y+data[k+2]*z-bias;
       const key=32768+Math.trunc(32767*d/(Math.abs(d)+8));keys[j]=key;bins[key]++;
     }
     let count=0;for(let j=65535;j>=0;j--){let c=bins[j];bins[j]=count;count+=c}
     for(let j=0;j<n;j++)order[bins[keys[j]]++]=j;
     heading[0]=x;heading[1]=y;heading[2]=z;
   }
   gl.bindTexture(gl.TEXTURE_2D,tex);gl.bufferData(gl.ARRAY_BUFFER,order,gl.DYNAMIC_DRAW);
   gl.uniform3f(uniform('eye'),eye.x,eye.y,eye.z);
   gl.uniformMatrix3fv(uniform('view'),false,[m[0],m[4],x,m[1],m[5],y,m[2],m[6],z]);
   gl.uniform2f(uniform('halfScreen'),w/2,h/2);gl.uniform1f(uniform('focal'),h*.5*camera.projectionMatrix.elements[5]);
   gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);
   gl.useProgram(pass);gl.bindTexture(gl.TEXTURE_2D,layer);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 request(0);return {render,request};
}
