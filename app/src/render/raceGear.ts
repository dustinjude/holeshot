import * as T from 'three';
import type { Ski } from '../race/core.generated.js';

// Paint the suit in the rig's rest pose so the bib stretches with the vest.
export function raceGear(M: T.MeshStandardMaterial, s: Ski, number: T.Texture) {
  const base=new T.Color(s.me ? '#ef3d12' : s.hull);
  const detail=new T.Color(s.me ? '#ffae2a' : s.trim);
  base.lerp(new T.Color('#182027'),s.me ? .23 : .355);
  detail.lerp(new T.Color('#273138'),.39);
  M.metalness=.012; M.roughness=.9; M.envMapIntensity=.255;
  M.customProgramCacheKey=()=>'hs-gear-2';
  M.onBeforeCompile=shader=>{
    shader.uniforms.uPlate={value:number};shader.uniforms.uPrint={value:s.blank?0:1};shader.uniforms.uJersey={value:base}; shader.uniforms.uPiping={value:detail};
    shader.vertexShader='varying vec3 vRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;'+
      'float tip=max(0.,abs(position.x)-.804);float bend=tip*21.;'+
      'transformed.x-=sign(position.x)*(tip-.0476*sin(bend));transformed.y-=.047*(1.-cos(bend));');
    shader.fragmentShader='varying vec3 vRest; uniform vec3 uJersey, uPiping;uniform sampler2D uPlate;uniform float uPrint;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float x=abs(vRest.x), y=vRest.y, z=vRest.z;
        float value=dot(diffuseColor.rgb, vec3(.3,.6,.1));
        vec3 suitInk=vec3(.049,.062,.079), frost=vec3(.72,.745,.754);
        bool lid=y>.665&&x<.155;
        if(lid){
          float cut=x-.044*sin(y*15.+z*4.);
          vec3 shell=mix(suitInk,uJersey,1.-smoothstep(.07,.078,cut));
          float strap=smoothstep(.771,.785,y)*(1.-smoothstep(.824,.837,y));
          shell=mix(shell,suitInk,.95*strap);
          shell*=.39+.61*smoothstep(.720,.749,y);
          shell=mix(shell,uPiping,1.-smoothstep(.004,.009,abs(cut-.049)));
          if(z>.075 && y>.765 && y<.872) shell=mix(vec3(.045,.088,.121),vec3(.61,.43,.22),smoothstep(.767,.863,y));
          diffuseColor.rgb=shell*(.52+.79*value)+diffuseColor.rgb*.086;
        }else if(y>.415&&x>.185&&y<.705){
          float q=x+.4*(y-.58)+.15*z;
          vec3 pane=q<.329?uJersey:(q<.34?frost:q<.71?suitInk*1.55:uJersey*.39);
          if(abs(q-.364)<.004||abs(q-.525)<.005||abs(q-.543)<.004)pane=mix(uPiping,frost,.47);
          if(q>.745) pane=mix(suitInk,uPiping,smoothstep(.36,.67,value));
          diffuseColor.rgb=pane*(.45+1.14*value);
        }else if(y>.13){
          float trimV=abs(x-.17+.07*cos(8.*y));
          diffuseColor.rgb=mix(suitInk*(.72+1.43*value),uJersey*.52,smoothstep(.117,.173,x));
          if(y<.473&&z>-.096){
            float tape=abs(fract(y*11.+.13*sin(19.*x+z*8.))-.5);
            if(tape<.23)diffuseColor.rgb=suitInk*.62;
            else diffuseColor.rgb*=.77+.28*value;
            if(tape>.202&&tape<.226)diffuseColor.rgb*=1.85;
          }
          if(trimV<.005||abs(y-.217)<.006)diffuseColor.rgb=uPiping*.49;
          if(z<-.085){
            float seam=abs(x-.161);
            vec3 base=mix(suitInk,uJersey,smoothstep(.144,.162,x));
            base*=.92+.08*smoothstep(.08,.29,abs(fract(y*19.)-.5));
            if(seam<.006||abs(y-.249)<.012)base=uPiping;
            if(y>.59)base=mix(base,uJersey,.62);
            diffuseColor.rgb=base*(.91+.5*value);
            vec2 bib=vec2(.5-vRest.x/.285,(y-.325)/.247);
            if(uPrint>.5&&abs(bib.x-.5)<.5&&abs(bib.y-.5)<.5){
                vec4 ink=texture2D(uPlate,bib);
                diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb*(.72+.179*value),ink.a);
              }
          }
        }else if(y>-.78){
          float seam=x+y*.049+.034*sin(22.*y+z*6.);
          vec3 legs=mix(suitInk*1.14,uJersey*.285,smoothstep(.115,.13,seam));
          if(abs(seam-.14)<.005)legs=uPiping*.73;
          if(y<-.31)legs=mix(legs,suitInk,.90);
          diffuseColor.rgb=legs*(.74+.35*value);if(y<-.04&&y>-.115)diffuseColor.rgb*=.65;
        }else{
          diffuseColor.rgb=suitInk*(.8+value)+vec3(.025,.031,.04);
          if(abs(y+.908)<.011) diffuseColor.rgb=uPiping*.75;
        }
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
         roughnessFactor=lid?.278:.844;
         float weave=sin(221.*vRest.y+23.*sin(vRest.x*32.))*sin(127.*vRest.x-87.*vRest.z);
         diffuseColor.rgb*=lid?1.0:.895+.081*weave+.105*value;`)
      .replace('#include <tonemapping_fragment>',`
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        gl_FragColor.rgb+=vec3(.69,.744,.754)*edge*(lid?.21:.072);
        if(lid&&z>.075&&y>.765&&y<.872){
          vec3 visor=reflect(-normalize(vViewPosition),normal);
          vec3 glass=mix(vec3(.016,.035,.047),vec3(.398,.428,.429),smoothstep(-.07,.048,visor.y));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,glass,.58);
        }
        #include <tonemapping_fragment>`);
  };
}
