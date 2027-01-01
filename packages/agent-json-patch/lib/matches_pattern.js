'use strict';

// MAIN //

/**
* Tests if a path is the one a pattern describes, or is below it.
*
* ## Notes
*
* -   In a pattern, `*` stands for any one segment, and `**` stands for everything below a path.
* -   `**` can be handled like `*`, because everything below a match also matches.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<string>} pattern - pattern tokens, from `parsePattern`
* @returns {boolean} boolean indicating if the path matches
*
* @example
* var bool = matchesPattern( [ 'items', 'eggs', 'qty' ], [ 'items', '*', 'qty' ] );
* // returns true
*
* bool = matchesPattern( [ 'items', 'eggs', 'price' ], [ 'items', '*', 'qty' ] );
* // returns false
*
* @example
* var bool = matchesPattern( [ 'cart', 'items', 'eggs' ], [ 'cart', '**' ] );
* // returns true
*
* bool = matchesPattern( [ 'cart' ], [ 'cart', '**' ] );
* // returns false
*/
function matchesPattern( tokens, pattern ) {
	var i;

	// A shorter path is above the pattern, so the pattern does not cover all of it:
	if ( tokens.length < pattern.length ) {
		return false;
	}

	for ( i = 0; i < pattern.length; i++ ) {
		if ( pattern[ i ] !== '*' && pattern[ i ] !== '**' && pattern[ i ] !== tokens[ i ] ) {
			return false;
		}
	}
	return true;
}


// EXPORTS //

module.exports = matchesPattern;
