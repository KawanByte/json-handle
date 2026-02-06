var oDefaultIni = {
	"able": true,
	"lang": 'en',
	"holdPanel": false,
	"showValue": true,
	"showIco": false,
	"showStyle": "",
	"showImg": true,
	"hideAdList": true,
	"showImgMode": 'hover',
	"openJhMode": 'win',
	"showArrLeng": false,
	"showLengthMode": 'array',
	"renderMode": 'rich',
	"saveKeyStatus": true,
	"adVer" : 0,
	"adIndex" : 0,
	"adShoot" : {},
	"adList" : [],
	"times" : 0
};

function mergeIni(oIni) {
	oIni = oIni || {};
	for (var k in oDefaultIni) {
		if(oIni[k] === undefined) {
			oIni[k] = oDefaultIni[k];
		}
	}
	return oIni;
}

function getIni(cb) {
	try{
		chrome.storage.local.get(['jhIni'], function (res) {
			var oIni = mergeIni((res && res.jhIni) || {});
			chrome.storage.local.set({jhIni:oIni}, function () {
				cb(oIni);
			});
		});
	}catch(e){
		// storage 权限缺失或异常时，兜底返回默认
		cb(mergeIni({}));
	}
}

function setIni(patch, cb) {
	getIni(function (oIni) {
		var k;
		for (k in patch) {if(patch.hasOwnProperty(k)) {
			oIni[k] = patch[k];
		}}
		chrome.storage.local.set({jhIni:oIni}, function () {
			cb && cb(oIni);
		});
	});
}

function setSessionJson(sJson, cb) {
	var api = (chrome.storage && chrome.storage.session) ? chrome.storage.session : chrome.storage.local;
	api.set({sJson:sJson}, function () {
		cb && cb();
	});
}

function getAndClearSessionJson(cb) {
	var api = (chrome.storage && chrome.storage.session) ? chrome.storage.session : chrome.storage.local;
	api.get(['sJson'], function (res) {
		var s = res && res.sJson;
		api.remove(['sJson'], function () {
			cb(s);
		});
	});
}

var Http = (function () {
	var _fun = function (oA){
		var oReq=_fun.createRequest(), oJson, i, l;
		if(oReq) {
			oA.headers = oA.headers || [];
			oA.method = oA.method || 'get';
			oA.async = oA.async === false?false:true;
			oA.clear = oA.clear === false?false:true;
			oA.resultType = oA.resultType || 'json';
			oA.onSuccess = oA.onSuccess || function () {};
			oA.onError = oA.onError || function () {};
			oA.onEnd = oA.onEnd || function () {};
			oReq.onreadystatechange=function(){
				var oReArg, bError = false, err;
				if(oReq.readyState == 1 && oA.onRead) {
					oA.onRead.call(oA, oReq, oA.context);
				}
				if(oReq.readyState == 2 && oA.onSent) {
					oA.onSent.call(oA, oReq, oA.context);
				}
				if(oReq.readyState == 3 && oA.onConnected) {
					oA.onConnected.call(oA, oReq, oA.context);
				}
				if(oReq.readyState == 4 && oA.onEnd) {
					switch(oA.resultType.toLowerCase()) {
						case 'text':
							oReArg = oReq.responseText;
							break;
						case 'xml':
							oReArg = oReq.responseXML;
							break;
						case 'xhr':
							oReArg = oReq;
							break;
						case 'json':
							if(!oReq.responseText) {
								bError = true;
							}else{
								oJson = JSON.parse(oReq.responseText);
								if(oJson.constructor === String) {
									bError = true;
								}else{
									oReArg = oJson;
								}
							}
							break;
						default:
							err = new Error('XHR.resultType 的值只能是 text | xml | xhr | json');
							err.message += err.stack;
							throw err;
					}
					if(oReq.status < 400 && !bError) {
						oA.onSuccess.call(oA, oReArg, oA.context);
					}else{
						oA.onError.call(oA, oReq, oA.context);
					}
					oA.onEnd.call(oA, oReq, oA.context);
				}
			};
			if(oA.clear) {
				if(oA.url.indexOf('?') != -1) {oA.url += '&';}
				else{oA.url += '?';}
				oA.url += 'clear_client_cache='+Math.random()+'_'+new Date().getTime();
			}
			oA.method = oA.method.toUpperCase();
			if(oA.method == 'GET' && oA.data) {
				if(oA.url.indexOf('?') != -1) {oA.url += '&';}
				else{oA.url += '?';}
				oA.url += oA.data;
			}
			oReq.open(oA.method,oA.url,oA.async,oA.un,oA.pw);//print_r('Value = '+oA.method+' || '+oA.url+' || '+oA.async+' || '+oA.un+' || '+oA.pw,false);
			oReq.setRequestHeader("request-method", "XMLHttpRequest");
			if(oA.method == 'POST') {
				oReq.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
			}
			if(oA.headers && oA.headers.length) {
				for(i=0, l=oA.headers.length; i<l; i++) {
					oReq.setRequestHeader(oA.headers[i][0], oA.headers[i][1]);
				}
			}
			if(!oA.data) {oA.data = null;}
			oReq.send(oA.data);
		}else{
			oReq = false;
		}
		return oReq;
	};

	_fun["createRequest"] = function(){
		for(var i=0; i<_fun.api.length; i++){
			try{
				var request=_fun.api[i]();
				return request;
			}
			catch(e){
				continue;
			}
		}
		//alert("XMLHttpRequest not supported");
		return false;
	};

	_fun["api"] = [
		function(){return new XMLHttpRequest();},
		function(){return new ActiveXObject("Microsoft.XMLHTTP");},
		function(){return new ActiveXObject("Msxml2.XMLHTTP");}
	];

	return _fun;
}());




var actionApi = chrome.action || chrome.browserAction;

actionApi.onClicked.addListener(function( tab ) {
	var jsonH_url = chrome.runtime.getURL("JSON-handle/JSON-handle.html");
	getIni(function (oIni) {
		if(oIni.openJhMode === 'tab') {
			chrome.tabs.create({"url":jsonH_url, "active":true});
		}else{
			chrome.windows.create({url: jsonH_url, type: "popup", width: 1024, height: 768});
		}
	});
});

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {


	switch(request.cmd) {
		case 'setJson':
			setSessionJson(request.sJson, function () {
				sendResponse({});
			});
			return true;
			break;
		case 'openTab':
			chrome.tabs.create({"url":request.data, "active":true}, function (oTab) {
				chrome.windows.update(oTab.windowId, {
					focused : true
				});
			});
			sendResponse({});
			break;
		case 'getAdData':
			var oHttp = Http({
				method:'GET',
				url:request.data.url,
				resultType:'json' ,
				onSuccess:function (oJson) {
					sendResponse(oJson);
				}
			});
			
			return true;
			break;
		case 'getJson':
			getAndClearSessionJson(function (s) {
				sendResponse(s);
			});
			return true;
			break;
		case 'setIni':
			setIni(request.oIni || {}, function () {
				sendResponse({});
			});
			return true;
			break;
		case 'getIni':
			getIni(function (oIni) {
				sendResponse(oIni);
			});
			return true;
			break;
		case 'getJhData':
			sendResponse({
				jhPath : chrome.runtime.getURL('JSON-handle/')
			});
			break;
		case 'env js ok':
		case 'content script ok':
			break;
		default:
			throw new Error('bg 收到的 cmd 不正确');
		
	}
	return false;
});
