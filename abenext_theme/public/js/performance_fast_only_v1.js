/* Temporary performance isolation while Theme Studio is paused.
 * No observers, timers, storage writes, network requests or form hooks.
 * Existing per-user Studio and performance preferences remain untouched. */
(function(){
    "use strict";
    if(!/^\/app(?:\/|$)/.test(location.pathname))return;
    document.documentElement.dataset.abPerformance="fast";
})();
