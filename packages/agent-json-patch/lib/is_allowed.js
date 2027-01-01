'use strict';

// MODULES //

var matchesPattern = require( './matches_pattern.js' );


// MAIN //

/**
* Tests if at least one pattern allows access to a path.
*
* ## Notes
*
* -   Access is denied by default, so nothing is allowed without patterns.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<Array<string>>} patterns - tokens of each pattern
* @returns {boolean} boolean indicating if access is allowed
*
* @example
* var patterns = [
*     [ 'title' ],
*     [ 'cart', '**' ]
* ];
*
* var bool = isAllowed( [ 'cart', 'total' ], patterns );
* // returns true
*
* bool = isAllowed( [ 'user', 'role' ], patterns );
* // returns false
*/
function isAllowed( tokens, patterns ) {
	var i;

	for ( i = 0; i < patterns.length; i++ ) {
		if ( matchesPattern( tokens, patterns[ i ] ) ) {
			return true;
		}
	}
	return false;
}


// EXPORTS //

module.exports = isAllowed;
