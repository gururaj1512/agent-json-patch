'use strict';

// MODULES //

var matchesPattern = require( './matches_pattern.js' );


// MAIN //

/**
* Tests if at least one pattern describes something below a path.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<Array<string>>} patterns - tokens of each pattern, from `parsePattern`
* @returns {boolean} boolean indicating if a pattern describes something below the path
*
* @example
* var patterns = [
*     [ 'cart', 'items', '*', 'qty' ]
* ];
*
* var bool = hasPatternBelow( [ 'cart', 'items' ], patterns );
* // returns true
*
* bool = hasPatternBelow( [ 'user' ], patterns );
* // returns false
*/
function hasPatternBelow( tokens, patterns ) {
	var i;

	for ( i = 0; i < patterns.length; i++ ) {
		// Compare the path with the start of the longer pattern:
		if ( patterns[ i ].length > tokens.length && matchesPattern( tokens, patterns[ i ].slice( 0, tokens.length ) ) ) {
			return true;
		}
	}
	return false;
}


// EXPORTS //

module.exports = hasPatternBelow;
