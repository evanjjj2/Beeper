(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports) module.exports=api;
  if(root) root.BeeperVMCore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const TOKEN_RE=/^[Bb][Ee][Ee][Pp]$/;
  function opcodeOf(token){
    return parseInt(Array.from(token,c=>c===c.toUpperCase()?"1":"0").join(""),2);
  }
  function parse(source){
    if(typeof source!=="string")throw new Error("Source must be text.");
    const firstBreak=source.indexOf("\n");
    const firstLine=(firstBreak<0?source:source.slice(0,firstBreak)).replace(/\r$/,"");
    const version=firstLine==="BEEPER/4"?4:3;
    let body=version===4?(firstBreak<0?"":source.slice(firstBreak+1)):source;
    const instructions=[];let i=0,line=version===4?2:1,col=1;
    while(i<body.length){
      const ch=body[i];
      if(/\s/.test(ch)){if(ch==="\n"){line++;col=1;}else col++;i++;continue;}
      const token=body.slice(i,i+4);
      if(token.length!==4||!TOKEN_RE.test(token))throw new Error("Invalid source at line "+line+", column "+col+": expected a four-letter Beeper token.");
      const opcode=opcodeOf(token);
      const ins={token,opcode,line,col};
      instructions.push(ins);i+=4;col+=4;
    }
    if(version===4){
      const decoded=[];
      for(let n=0;n<instructions.length;n++){
        const ins=instructions[n];
        if(ins.opcode!==0){decoded.push(ins);continue;}
        if(n+1>=instructions.length)throw new Error("Truncated v4 extension escape at line "+ins.line+", column "+ins.col+".");
        const id=instructions[++n].opcode;
        if(id<1||id>4)throw new Error("Unknown v4 extension ID "+id+" at line "+ins.line+", column "+ins.col+".");
        const ext={kind:"extension",extensionId:id,line:ins.line,col:ins.col};
        if(id===1||id===4){
          if(n+2>=instructions.length)throw new Error("Truncated operand for v4 extension "+id+".");
          const hi=instructions[++n].opcode,lo=instructions[++n].opcode;
          ext.immediate=(hi<<4)|lo;
        }
        decoded.push(ext);
      }
      instructions.length=0;
      instructions.push(...decoded);
    }
    const stack=[],pairs=new Map();
    instructions.forEach((ins,index)=>{
      if(ins.opcode===6){stack.push(index);}
      if(ins.opcode===5){if(!stack.length)throw new Error("Unmatched loop end at line "+ins.line+", column "+ins.col+".");const start=stack.pop();pairs.set(start,index);pairs.set(index,start);}
    });
    if(stack.length){const ins=instructions[stack[stack.length-1]];throw new Error("Unmatched loop start at line "+ins.line+", column "+ins.col+".");}
    return {instructions,pairs,version};
  }
  function createMachine(parsed,options){
    options=options||{};
    const tapeSize=options.tapeSize||30000,maxSteps=options.maxSteps||1000000;
    if(!Number.isSafeInteger(tapeSize)||tapeSize<1)throw new Error("Invalid tape size.");
    if(!Number.isSafeInteger(maxSteps)||maxSteps<1)throw new Error("Invalid instruction limit.");
    let input;
    if(options.inputBytes instanceof Uint8Array)input=options.inputBytes;
    else if(typeof options.input==="string")input=new TextEncoder().encode(options.input);
    else input=new Uint8Array(0);
    return {version:parsed.version||3,program:parsed.instructions,pairs:parsed.pairs,tape:new Uint8Array(tapeSize),ptr:0,pc:0,steps:0,clip:0,input,inputPos:0,outputBytes:[],halted:false,yielded:false,error:null,tapeSize,maxSteps,syscall:typeof options.syscall==="function"?options.syscall:null};
  }
  function step(vm){
    if(vm.halted||vm.error||vm.yielded)return false;
    if(vm.pc>=vm.program.length){vm.halted=true;return false;}
    if(vm.steps>=vm.maxSteps){vm.error="Execution stopped: step limit reached.";vm.halted=true;throw new Error(vm.error);}
    const ins=vm.program[vm.pc],op=ins.opcode,cell=()=>vm.tape[vm.ptr];vm.steps++;
    if(ins.kind==="extension"){
      switch(ins.extensionId){
        case 1:{
          if(!vm.syscall)throw new Error("PSI SYS unavailable: this host has not installed a system-call adapter.");
          const status=vm.syscall(ins.immediate,vm.tape,vm.ptr,vm);
          if(!Number.isInteger(status)||status<0||status>255)throw new Error("PSI SYS adapter must return an unsigned 8-bit status code.");
          vm.tape[vm.ptr]=status;
          break;
        }
        case 2:vm.yielded=true;break;
        case 3:vm.halted=true;break;
        case 4:throw new Error("Beeper trap "+ins.immediate+".");
        default:throw new Error("Invalid v4 extension.");
      }
      vm.pc++;
      if(vm.pc>=vm.program.length)vm.halted=true;
      return true;
    }
    switch(op){
      case 15:vm.tape[vm.ptr]=(cell()+1)&255;break;
      case 14:vm.tape[vm.ptr]=(cell()-1)&255;break;
      case 13:vm.tape[vm.ptr]=(cell()+10)&255;break;
      case 12:vm.tape[vm.ptr]=(cell()-10)&255;break;
      case 11:if(vm.ptr===vm.tapeSize-1)throw new Error("Memory boundary reached: cannot move right.");vm.ptr++;break;
      case 10:if(vm.ptr===0)throw new Error("Memory boundary reached: cannot move left.");vm.ptr--;break;
      case 9:vm.outputBytes.push(cell());break;
      case 8:for(const ch of String(cell()))vm.outputBytes.push(ch.charCodeAt(0));break;
      case 7:vm.tape[vm.ptr]=vm.inputPos<vm.input.length?vm.input[vm.inputPos++]:0;break;
      case 6:if(cell()===0)vm.pc=vm.pairs.get(vm.pc);break;
      case 5:if(cell()!==0)vm.pc=vm.pairs.get(vm.pc);break;
      case 4:vm.tape[vm.ptr]=0;break;
      case 3:vm.clip=cell();break;
      case 2:vm.tape[vm.ptr]=vm.clip;break;
      case 1:if(cell()===0)vm.pc++;break;
      case 0:break;
      default:throw new Error("Invalid opcode.");
    }
    vm.pc++;
    if(vm.pc>=vm.program.length)vm.halted=true;
    return true;
  }
  function run(vm,budget){
    let count=0;budget=budget||Infinity;vm.yielded=false;
    try{while(!vm.halted&&!vm.error&&!vm.yielded&&count<budget){step(vm);count++;}}
    catch(e){vm.error=e.message;vm.halted=true;}
    return vm;
  }
  return {parse,createMachine,step,run};
});
