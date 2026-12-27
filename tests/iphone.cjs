// No network, payment or customer session is needed for these installation tests.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.resolve(__dirname,fs.existsSync(path.resolve(__dirname,"../index.html")) ? ".." : "../dist/client");
const read = file=>fs.readFileSync(fs.existsSync(path.resolve(dir,file))?path.resolve(dir,file):path.resolve(__dirname,"../templates",file),"utf8");

test("The iPhone guide and homepage offer the same app identity and launch the shop",()=>{
  for(const route of ["index.html","iphone.html"]){
    const page=read(route);
    assert.match(page,/<link rel="manifest" href="app.webmanifest">/);
    assert.match(page,/<meta name="apple-mobile-web-app-title" content="Royal Ranch">/);
    assert.match(page,/<link rel="apple-touch-icon" href="images\/touch-icon.png">/);
  }
  const info=JSON.parse(read("app.webmanifest"));
  assert.deepEqual([info.start_url,info.id,info.scope,info.display],["/","/","/","standalone"]);
  for (const icon of info.icons){
    const png=fs.readFileSync(path.resolve(dir,icon.src));
    assert.equal(png.readUInt32BE(16)+"x"+png.readUInt32BE(20),icon.sizes);
  }
});

test("Safari shows the instructions, installed launches skip the guide and copying fails gracefully",async()=>{
  for (const mode of ["safari","ios","standalone","no clipboard"]) {
    const nodes={},destinations=[],copied=[];
    const navigator={standalone:mode==="ios",clipboard:{async writeText(url){if(mode==="no clipboard")throw Error();copied.push(url);}}};
    const window={navigator,matchMedia:()=>({matches:mode==="standalone"}),location:{replace:s=>destinations.push(s)}};
    const document={getElementById:key=>nodes[key]??={}};
    vm.runInNewContext(read("js/iphone.js"),{window,navigator,document});
    if(mode==="ios"||mode==="standalone"){assert.deepEqual(destinations,["/"]);continue;}
    assert.equal(destinations.length,0);
    await nodes["copy-setup"].onclick();
    if(mode==="safari")assert.deepEqual(copied,["https://royalranchluxury.shop/iphone"]);
    else assert.match(nodes["copy-status"].textContent,/royalranchluxury.shop\/iphone/);
  }
});

test("Only installed windows get the tab bar, including nested product routes",()=>{
  const main=read("js/main.js");
  const source=main.slice(main.indexOf("const symbols ="),main.indexOf("let toastTimer;"))+
    main.slice(main.indexOf("function homeScreenNavigation()"),main.indexOf("function updateBadges()"));
  for(const mode of ["safari","ios","standalone","file"]) {
    const navs=[],classes=[];
    const window={navigator:{standalone:mode==="ios"},matchMedia:()=>({matches:mode==="standalone"||mode==="file"})};
    const document={body:{classList:{add:c=>classes.push(c)},append:nav=>navs.push(nav)},createElement:()=>({setAttribute(){}})};
    vm.runInNewContext(source+"\nhomeScreenNavigation();",{window,document,directFile:mode==="file",page:"product"});
    if(mode==="safari"||mode==="file"){assert.deepEqual(navs,[]);continue;}
    assert.deepEqual(classes,["rr-app"]);
    assert.equal(navs.length,1);
    assert.match(navs[0].innerHTML,/shop.html" aria-current="page"/);
    assert.ok(read("products/rr-1/index.html").includes('<base href="../../">'));
    assert.deepEqual(Array.from(navs[0].innerHTML.matchAll(/href="([^"]+)"/g),m=>m[1]),["index.html","shop.html","wishlist.html","cart.html","account.html"]);
  }
});
