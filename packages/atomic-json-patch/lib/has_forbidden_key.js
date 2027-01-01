'use strict';

// VARIABLES //

// Keys which could give access to the prototype of an object:
var FORBIDDEN_KEYS = [ '__proto__', 'constructor', 'prototype' ];


// MAIN //

/**
* Tests if a path contains a key which is not allowed in a path.
*
* ## Notes
*
* -   The forbidden keys are `__proto__`, `constructor` and `prototype`. Writing to them could change the prototype of other objects.
*
* @private
* @param {Array<string>} tokens - reference tokens
* @returns {boolean} boolean indicating if a path contains a forbidden key
*
* @example
* var bool = hasForbiddenKey( [ 'a', '__proto__' ] );
* // returns true
*
* @example
* var bool = hasForbiddenKey( [ 'a', 'b' ] );
* // returns false
*/
function hasForbiddenKey( tokens ) {
	var i;

	for ( i = 0; i < tokens.length; i++ ) {
		if ( FORBIDDEN_KEYS.includes( tokens[ i ] ) ) {
			return true;
		}
	}
	return false;
}


// EXPORTS //

module.exports = hasForbiddenKey;
