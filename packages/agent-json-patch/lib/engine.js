'use strict';

/*
    The only file which loads the patch engine.
    To use another engine, change this file and keep the same function names.
*/

// MODULES //

var engine = require( 'atomic-json-patch' );


// EXPORTS //

module.exports = {
	'apply': engine.apply,
	'formatPointer': engine.formatPointer,
	'parsePointer': engine.parsePointer
};
