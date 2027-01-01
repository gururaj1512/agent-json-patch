'use strict';

// VARIABLES //

// Matches `0` or `12`, but not `01`, `-1` or `-`:
var RE_INDEX = /^(?:0|[1-9][0-9]*)$/;


// MAIN //

/**
* Tests if a reference token is an array index (RFC 6901, section 4).
*
* ## Notes
*
* -   An index is `0`, or digits without a leading zero. `-` is not an index.
* -   Does not check if an array has the index.
*
* @private
* @param {string} token - reference token
* @returns {boolean} boolean indicating if a token is an array index
*
* @example
* var bool = isIndex( '12' );
* // returns true
*
* @example
* var bool = isIndex( '01' );
* // returns false
*/
function isIndex( token ) {
	return RE_INDEX.test( token );
}


// EXPORTS //

module.exports = isIndex;
