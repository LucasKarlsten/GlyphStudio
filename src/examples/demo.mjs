import { iconText } from './default-icons.mjs';
const key=(t,x,y,opacity=1,color='#8ce4bc',ease='out')=>({t,x,y,opacity,color,ease});
export function createDemo(){return {width:48,height:15,duration:2.4,fps:24,layers:[{name:'Spark',text:iconText('Spark'),effect:'orbit',strength:.85,effect2:'glitch',strength2:.25,start:0,end:1.2,keys:[key(0,16,0),key(1.2,16,0)]},{name:'Title',text:'G L Y P H   S T U D I O',effect:'decode',start:.6,end:1.6,keys:[key(0,12,10,1,'#e1e9f2')]},{name:'Subtitle',text:'create motion, not frames.',effect:'reveal',start:1.2,end:2.2,keys:[key(0,11,12,1,'#8397ab')]}]};}
