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
* -   Does not know which kind of access is meant. Pass the patterns of `read` to check reading, and those of `write` to check writing.
* -   Each pattern is tested alone. Allowing every field of an object does not allow the object itself.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<Array<string>>} patterns - tokens of each pattern, from `parsePattern`
* @returns {boolean} boolean indicating if access is allowed
*
* @example
* // From `[ '/title', '/cart/**' ]`:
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
*
* @example
* var bool = isAllowed( [ 'title' ], [] );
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
