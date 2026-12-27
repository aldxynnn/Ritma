// All authoring dimensions use +Z down the aisle. Three.js looks down -Z.
export const vertexShader = `
precision highp float;
uniform mat4 projectionMatrix,modelViewMatrix;
in vec3 position,normal,color;
in float material,sliding;
in vec2 uv,lightUV;
uniform float entry,studio;
uniform bool mirrorPass;
out vec3 P,N,C;
out vec2 U,H;
flat out float M;
void main(){
  P=position;
  P.x+=sign(sliding)*(abs(sliding)>1.5?entry:studio);
  H=lightUV/4096.;
  N=normal;C=color;U=uv;M=material;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(P.x,mirrorPass?-P.y:P.y,-P.z,1.);
}`;

export const fragmentShader = `
precision highp float;
in vec3 P,N,C;
in vec2 U,H;
flat in float M;
out vec4 outColor;
uniform sampler2D lettering,plates,grain,greenery,irradiance,albedo,detail,probe,mirror;
uniform bool mirrorPass, glossy,lit,textured;
uniform vec3 eye;
uniform vec2 resolution;
uniform float exposure;

vec3 environment(vec3 dir,float lod) {
  return textureLod(probe,vec2(.5+atan(dir.x,dir.z)*.159155,.5-asin(clamp(dir.y,-1.,1.))*.31831),lod).rgb;
}
vec3 film(vec3 a) {
  // Shoulder compression keeps the shafts of sunlight off the clipping point.
  a=max(vec3(0.),a*exposure);
  vec3 excess=max(a-.73,0.);
  return min(a,vec3(.73))+.27*(1.-exp(-excess*3.7));
}
void main(){
    if(M==6.){
      vec3 sky=texture(greenery,U).rgb;
      vec3 transmission=mix(sky,vec3(dot(sky,vec3(.25,.6,.15))),.27);
      outColor=vec4(transmission*vec3(.93,1.,1.06)+vec3(.14,.13,.13),1.);
      return;
    }
    if(M==40.){
      vec3 n=normalize(N);
      float veins=U.x*172.-sqrt(U.y)*11.;
      float fleck=.056*sin(veins)*(1.-smoothstep(.8,3.,fwidth(veins)));
      float s=smoothstep(-4.,4.,P.x)*max(.0,dot(n,normalize(vec3(1.,.54,.68))));
      vec3 color=C*(.29+.32*U.x+.14*n.x+fleck)+s*vec3(.34,.33,.09);
      color+=vec3(.11,.11,.04)*(1.-smoothstep(0.,.042,U.y));
      color+=vec3(.23,.23,.18)*pow(abs(dot(n,normalize(eye-P+vec3(2.,2.,3.)))),15.);
      color*=.70+.35*smoothstep(.0,.85,U.x);
      outColor=vec4(color,1.);return;
    }
    if(M>=30.){
      vec2 d=U*2.-1.;
      float r=length(d);
      if(r>.991)discard;
      vec3 ink=texture(plates,vec2(1.-U.x,(U.y+M-30.)/3.)).rgb;
      float glint=max(0.,dot(d,vec2(.62,-.78)));
      outColor=vec4(ink*(.67+.47*glint)+vec3(.28,.23,.16)*glint*smoothstep(.9,.99,r),1.);
      return;
    }
    if(M>=10.){
      float a=texture(lettering,vec2(U.x,(U.y+M-10.)/12.)).a;
      if(a<.08) discard;
      outColor=vec4(C*(.94+.18*a),mirrorPass?1.:smoothstep(.12,.72,a)); return;
    }
    if(M==8.){
      float r=length(U-.5);
      if(r>.49) discard;
      outColor=vec4(vec3(.023+smoothstep(.37,.47,r)*U.y*.52),1.);return;
    }
    if(M==9.){
      float glow=1.-smoothstep(2.84,3.14,P.y);
      float pleat=abs(N.y)>.9?0.:.04*sin(atan(N.x,N.z)*96.);
      outColor=vec4(vec3(1.,.83,.57)*(.75+.42*glow+pleat),1.);return;
    }
    if(M==4.) {outColor=vec4(C,1.);return;}

    vec3 n=normalize(N),v=normalize(eye-P);
    vec3 light=vec3(.49,.48,.475)+.24*max(0.,n.y)+.15*max(0.,n.x);
    if(lit && H.x>0.)light=texture(irradiance,H).rgb*1.732;
    if(P.z>27.43 && M==1. && n.z<-.9)light=vec3(.65,.55,.48)+vec3(.14)*P.x/5.;
    if(mirrorPass){outColor=vec4(film(C*light*1.39),1.);return;}

    bool floorSurface=n.y>.99 && abs(P.y)<.001;
    vec3 tangent=abs(n.x)>.8?vec3(0,0,1):vec3(1,0,0);
    vec3 bitangent=abs(n.y)>.8?vec3(0,0,1):vec3(0,1,0);
    vec2 uv=vec2(dot(tangent,P),dot(bitangent,P));
    float noise=texture(grain,uv*1.25).r-.5;
    float rough=.55;
    vec3 base=C;
    if(textured && (M==1.||M==2.||M==3.||M==7.)){
      float layer=M==7.?3.:M-1.;
      vec2 tile=uv/(M==2.?2.5:M==7.?2.2:M==3.?3.4:1.47);
      bool vertical=M==1. && abs(n.y)<.9 && (abs(n.z)>.8 || P.y>1.);
      if(vertical)tile=tile.yx;
      vec2 coord=(fract(tile)*.988+.006+vec2(0.,layer))*vec2(1.,.25);
      vec2 dx=dFdx(tile)*vec2(1.,.25),dy=dFdy(tile)*vec2(1.,.25);
      vec3 data=textureGrad(detail,coord,dx,dy).rgb;
      vec3 diffuse=textureGrad(albedo,coord,dx,dy).rgb;
      vec2 slope=data.rg*2.-1.;
      if(vertical)slope=slope.yx;
      n=normalize(n+(slope.x*tangent-slope.y*bitangent)*(M==2.?.55:1.4));
      rough=clamp(data.b,.18,.93);
      if(M==1.)base=C*diffuse*2.23;
      if(M==2.)base=diffuse*1.59+.025+noise*.049+.134*smoothstep(.41,.50,noise);
      if(M==3.)base=C*mix(vec3(1.),diffuse*vec3(1.45,1.58,1.93),.92);
      if(M==7.)base=diffuse*vec3(1.,1.08,1.23);
    }

    float dist=length(P-eye);
    float rim=pow(clamp(1.-dot(v,n),0.,1.),4.);
    vec3 ray=reflect(-v,n);
    vec3 warm=vec3(1.,.736,.41);
    vec3 rgb=base*(.068+1.26*light);
    if(M==5.){
      // Soft highlights along brushed brass rails and plated steel.
      float brushed=texture(grain,uv*vec2(.05,3.8)).r-.5;
      float bar=pow(max(dot(ray,normalize(vec3(.85,.72,.44))),0.),24.);
      vec3 env=environment(ray,2.1+noise*.48);
      vec3 fresnel=mix(C,vec3(.86),rim);
      rgb=base*light*.57+env*fresnel*(1.92+.31*brushed)+.08*env+vec3(.045,.067,.085)*n.y;
      rgb+=bar*fresnel*(.72+.21*noise);
    }
    if(M==0.){
      vec2 edge=min(U,1.-U);
      float bevel=1.-smoothstep(0.,.035,min(edge.x,edge.y));
      if(U.x>0. && U.y>0.)rgb+=vec3(.105,.086,.075)*bevel*(1.-U.y*.85);
      rgb+=environment(ray,4.25)*(.09+rim*.37)*(.9+.21*noise);
    }
    if(floorSurface){
      vec3 room=environment(ray,4.+rough);
      if(glossy){
        vec2 at=gl_FragCoord.xy/resolution+n.xz*.014;
        room=textureLod(mirror,at,(M==2.?2.6:1.65)+rough+min(.9,dist*.077)).rgb;
      }
      float f=M==2.?.052+.12*rim:M==3.?.32+.5*rim:.13+.39*rim;
      rgb=mix(rgb,room*1.18,f);
      if(M==3.){
        vec2 joints=abs(fract(P.xz/1.22+.5)-.5);
        vec2 aa=fwidth(P.xz);
        rgb*=.83+.17*min(smoothstep(0.,.002+aa.x,joints.x),smoothstep(0.,.002+aa.y,joints.y));
      }
    }
    // Recessed LED edges, uplights, and reflected light around the reveals.
    if(P.z>26.7){
      float arch=length(vec2(mod(P.x+1.61,3.22)-1.61,max(P.y-2.36,0.)));
      rgb+=warm*.83*exp(-abs(arch-1.4)*10.);
    }
    vec2 edge=vec2(abs(P.x)-1.3,min(abs(P.z),abs(P.z-16.)));
    rgb+=warm*.57*exp(-length(edge)*4.)*(1.-smoothstep(2.5,3.7,P.y));
    rgb+=warm*.26*exp(-abs(P.y-.81)*4.-abs(P.z-27.32)*1.8);
    if(abs(P.z-5.8)<.01 || abs(P.z+.29)<.01){
      vec2 mark=P.xy-(P.z<0.?vec2(0,3.48):vec2(-3.48,2.065));
      rgb+=warm*.31*exp(-dot(mark*vec2(1.,3.9),mark*vec2(1.,3.9)));
    }
    if(P.z<.4)rgb+=warm*.32*exp(-abs(abs(P.x)-2.935)*7.-abs(P.z+.27)*3.);
    float shaft=pow(max(dot(-v,normalize(vec3(1.,.54,.68))),0.),8.);
    rgb+=warm*.25*shaft*min(dist*.43,1.);
    rgb=mix(rgb,vec3(.73,.58,.45),min(.24,dist*.0045));
    outColor=vec4(film(rgb),1.);
}`;
