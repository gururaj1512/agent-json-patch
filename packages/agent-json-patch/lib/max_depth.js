'use strict';

/*
    Number of levels a state can have.
    This is low enough to never overflow the call stack, and it also stops values which contain themselves.
*/
var MAX_DEPTH = 1000;


// EXPORTS //

module.exports = MAX_DEPTH;
