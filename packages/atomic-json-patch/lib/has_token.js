'use strict';

// MODULES //

var isObject = require( './is_object.js' );
var isIndex = require( './is_index.js' );


// MAIN //

/**
* Tests if an array or object has a value at a reference token.
*
* ## Notes
*
* -   Ignores inherited properties, such as `toString`, and array properties, such as `length`.
* -   An undefined property counts as absent.
* -   Returns `false` for `-`, as it refers to the position after the last item (RFC 6901, section 4).
*
* @private
* @param {*} container - value to search
* @param {string} token - reference token
* @returns {boolean} boolean indicating if there is a value
*
* @example
* var bool = hasToken( [ 'a', 'b' ], '1' );
* // returns true
*
* @example
* var bool = hasToken( [ 'a', 'b' ], '01' );
* // returns false
*/
function hasToken( container, token ) {
	if ( Array.isArray( container ) ) {
		return isIndex( token ) && Number( token ) < container.length;
	}
	return isObject( container ) && Object.hasOwn( container, token ) && container[ token ] !== void 0;
}


// EXPORTS //

module.exports = hasToken;
