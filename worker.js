chrome.action.onClicked.addListener(async tab => {
  try {
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['culori.min.js','qa.js']});
    await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>globalThis.layoutLint()});
    await chrome.action.setBadgeText({tabId:tab.id,text:''});
  } catch {
    await chrome.action.setBadgeText({tabId:tab.id,text:'N/A'});
  }
});
