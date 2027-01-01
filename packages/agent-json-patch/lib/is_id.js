'use strict';

// MODULES //

var isForbiddenKey = require( './is_forbidden_key.js' );


// MAIN //

/**
* Tests if a value can be the ID of an item.
*
* ## Notes
*
* -   An ID is a finite number, or a string which is not empty and not a forbidden key.
*
* @private
* @param {*} value - value to test
* @returns {boolean} boolean indicating if a value can be an ID
*
* @example
* var bool = isId( 'eggs' );
* // returns true
*
* bool = isId( '' );
* // returns false
*/
function isId( value ) {
	if ( typeof value === 'string' ) {
		return value !== '' && !isForbiddenKey( value );
	}
	return Number.isFinite( value );
}


// EXPORTS //

module.exports = isId;
