define([
    'jquery',
    'json.sortify',
    '/components/nthen/index.js',
    '/common/sframe-common.js',
    '/common/sframe-app-framework.js',
    '/common/sframe-common-codemirror.js',
    '/common/common-util.js',
    '/common/common-hash.js',
    '/common/common-interface.js',
    '/common/common-ui-elements.js',
    '/common/inner/common-mediatag.js',
    '/customize/messages.js',
    '/common/hyperscript.js',
    '/common/text-cursor.js',
    '/common/diffMarked.js',
    '/components/chainpad/chainpad.dist.js',
    'cm/lib/codemirror',

    'cm/mode/gfm/gfm',
    'cm/addon/edit/closebrackets',
    'cm/addon/edit/matchbrackets',
    'cm/addon/edit/trailingspace',
    'cm/addon/selection/active-line',
    'cm/addon/search/search',
    'cm/addon/search/match-highlighter',

    'css!/components/codemirror/lib/codemirror.css',
    'css!/components/codemirror/addon/dialog/dialog.css',
    'css!/components/codemirror/addon/fold/foldgutter.css',
    'less!/cool/app-cool.less' 
], function (
    $,
    Sortify,
    nThen,
    SFCommon,
    Framework,
    SFCodeMirror,
    Util,
    Hash,
    UI,
    UIElements,
    MT,
    Messages,
    h,
    TextCursor,
    DiffMd,
    ChainPad,
    CodeMirror,
    Export)
{

    var verbose = function (x) { console.log(x); };
    // verbose = function () {}; // comment out to enable verbose logging
    window.coolId = Math.floor(Math.random()*1000000);
    window.coolEventId = 0;

    var initCool = function (framework, document) {
        verbose("In initCool", window.cool);
        if (!document) {
            verbose("Initializing with default content");
            document = { eventList : [], eventMap : {}};
        } else {
            verbose("Initializing with content " + document);
        }

        var md = framework._.cpNfInner.metadataMgr.getPrivateData();
        var _tagsAnd = Util.find(md, ['settings', 'cool', 'tagsAnd']);

        framework._.cpNfInner.metadataMgr.onChange(function () {
            var md = framework._.cpNfInner.metadataMgr.getPrivateData();
            console.log("In onChange");
        });

        var $container = $('#cp-app-cool-content');
        var $cContainer = $('#cp-app-cool-container');
        return { content : document };
    };

    var sendMessages = function (commandList) {
        if (commandList.length>0) {
          // we need to clone here because otherwise we consume the events
          let max = Math.min(1, commandList.length);
          for (let i=0;i<max;i++) {
              let commandId = commandList.shift();
              let command = window.cool.content.eventMap[commandId];
              if (command) {
                   console.log("Sending command", command);
                   window.frames[0].app.socket.socket.send(command.msg);
              }     
          }
          if (commandList.length>0) {
             window.setTimeout(function() { sendMessages(commandList); }, 50);
          } else {
             window.cool.dataLoaded = true;
          }
        }
    }

    var mkHelpMenu = function (framework) {
        var $toolbarContainer = $('#cp-app-cool-container');

        var helpMenu = framework._.sfCommon.createHelpMenu(['cool']);
        $toolbarContainer.prepend(helpMenu.menu);

        framework._.toolbar.$drawer.append(helpMenu.button);
    };

    // Start of the main loop
    var andThen2 = function (framework) {

        var $container = $('#cp-app-cool-content');
        window.framework = framework;

        var privateData = framework._.cpNfInner.metadataMgr.getPrivateData();
        if (!privateData.isEmbed) {
            mkHelpMenu(framework);
        }

        if (framework.isReadOnly() || framework.isLocked()) {
            $container.addClass('cp-app-readonly');
        }
 
        /*
        framework.setFileImporter({accept: ['.json', 'application/json']}, function (content) {
            var parsed;
            try { parsed = JSON.parse(content); }
            catch (e) { return void console.error(e); }

            if (parsed && parsed.id && parsed.lists && parsed.cards) {
                return { content: Export.import(parsed) };
            }

            return { content: parsed };
        });

        framework.setFileExporter('.json', function () {
            return new Blob([JSON.stringify(kanban.getBoardsJSON(), 0, 2)], {
                type: 'application/json',
            });
        });
        */

        framework.onEditableChange(function (unlocked) {
            if (framework.isReadOnly()) { return; }
            if (!window.cool) { return; }
            if (unlocked) {
                // kanban.options.readOnly = false;
                return void $container.removeClass('cp-app-readonly');
            }
            // kanban.options.readOnly = true;
            $container.addClass('cp-app-readonly');
            $container.find('.kanban-edit-item').remove();
        });

        framework.onContentUpdate(function (newContent) {
            // Init if needed
            console.log("onContentUpdate", newContent);
            if (!window.cool) {
                window.cool = initCool(framework, (newContent || { eventList : [], eventMap : {}})); 
                console.log("cool needed initialization");
                window.cool.dataToLoad = [...newContent.eventList];
                window.cool.dataReadyToLoad = false;
                window.cool.dataLoaded = false;
                if (newContent.eventList) {
                    console.log("Setting events from onContentUpdate", newContent.eventMap);
		    window.cool.content.eventList = newContent.eventList;
		    window.cool.content.eventMap = newContent.eventMap;
                }
                return;
            } else {
                console.log("Checking if new content arrived");
                // console.log("Checking if new content arrived", newContent.eventList.length, window.cool.content.eventList.length);
                let newEventList = newContent.eventList;
                let oldEventList = window.cool.content.eventList;
                if (newEventList && newEventList.length>oldEventList.length) {
                    console.log("Found new event");
                    for (let i=oldEventList.length;i<newEventList.length;i++) {
                        let commandId = newEventList[i];
                        let command = newContent.eventMap[commandId]; 
                        console.log("Sending command from network", command);
                        addCommand(command.msg, command.sessionId, commandId);
                        if (command)
                           window.frames[0].app.socket.socket.send(command.msg);
                    }

                }
            }

            /*
            // Need to update the content
            verbose("Content should be updated to " + newContent);
            var currentContent = kanban.getBoardsJSON();
            var remoteContent = newContent.content;

            if (Sortify(currentContent) !== Sortify(remoteContent)) {
                var cursor = getCursor();
                verbose("Content is different.. Applying content");
                kanban.options.boards = remoteContent;
                updateBoards(framework, kanban, remoteContent);
                restoreCursor(cursor);
                onRemoteChange.fire();
            }
            */
        });

        framework.setContentGetter(function () {
            if (!window.cool) {
                console.log("NOT INITIALIZED");
                return {
                    content: { eventList : [], eventMap : {}} 
                };
            } else {
                return window.cool.content;
            }
        });

        framework.onReady(function () {
            $("#cp-app-cool-content").focus();
            // var content = kanban.getBoardsJSON();
            // cleanData(content);
        });

        framework.onDefaultContentNeeded(function () {
            console.log("In onDefaultContentNeeded");
            if (window.cool && window.cool.content) {
               console.log("onDefaultContentNeeded already initialized");
               return window.cool.content;
            } else {
               console.log("onDefaultContentNeeded need initialization");
               window.cool = initCool(framework, { eventList : [], eventMap : {}});
               return window.cool.content;
            }
        });

        window.addCommand = function(msg, sessId, commandId) {
            let sessionId = sessId || window.framework._.cpNfInner.metadataMgr.getNetfluxId();
            let id = commandId;
            if (!id) {
              window.coolEventId++;
              id = window.coolId * 100000 + window.coolEventId;
            } 
            window.cool.content.eventMap[id] = { msg : msg, sessionId : sessionId };
            window.cool.content.eventList.push(id);
        }

        window.sendMessages = function() {
            if (window.cool.dataToLoad)
                  sendMessages(window.cool.dataToLoad);
        }

        window.onCOOLMessage = function(msg) {
            console.log("onCoolMessage: ", msg);
            if (!window.cool) {
                console.log("NOT INITIALIZED");
            } else {
               if (window.cool.dataToLoad && window.cool.dataLoaded==false && window.cool.dataReadyToLoad) {
                  sendMessages(window.cool.dataToLoad);
               }
               if (!window.cool.dataReadyToLoad && msg.startsWith("tile")) {
                  console.log("Setting cool to ready to load");
                  window.cool.dataReadyToLoad = true;
               }

               if (!msg.startsWith("tile")
                 &&!msg.startsWith("client")
                 &&!msg.startsWith("coolclient")
                 &&!msg.startsWith("load url")
                 &&!msg.startsWith("commandvalues")
                 &&!msg.startsWith("requestloksession")
               ) {
                  if (window.cool && window.cool.content && window.cool.content.eventList) {
                     addCommand(msg);
	             window.framework.localChange();
                  }
               }
            }
        }

        framework.start();
    };

    var main = function () {
        // var framework;
        nThen(function (waitFor) {

            // Framework init 
            Framework.create({
                toolbarContainer: '#cme_toolbox',
                contentContainer: '#cp-app-cool-editor',
            }, waitFor(function (framework) {
                andThen2(framework);
            }));
        });
    };
    main();
});
