'use strict';

// VARIABLES //

// Keys which could give access to the prototype of an object:
var FORBIDDEN_KEYS = [ '__proto__', 'constructor', 'prototype' ];


// MAIN //

/**
* Tests if a key is not allowed in a path or value.
*
* ## Notes
*
* -   The forbidden keys are `__proto__`, `constructor` and `prototype`. Writing to them could change the prototype of other objects.
* -   Only the exact key is forbidden, so `Constructor` is allowed.
*
* @private
* @param {string} key - key to test
* @returns {boolean} boolean indicating if a key is forbidden
*
* @example
* var bool = isForbiddenKey( '__proto__' );
* // returns true
*
* @example
* var bool = isForbiddenKey( 'qty' );
* // returns false
*/
function isForbiddenKey( key ) {
	return FORBIDDEN_KEYS.includes( key );
}


// EXPORTS //

module.exports = isForbiddenKey;
