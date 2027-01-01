'use strict';

// MAIN //

/**
* Tests if a path is the one a pattern describes, or is below it.
*
* ## Notes
*
* -   Paths below also match, as granting a path grants the whole value at that path.
* -   For this reason, `**` can be handled like `*`. Both need one more segment, and everything below that segment matches anyway.
* -   Wildcards only work in the pattern. In a path, `*` is an ordinary key.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<string>} pattern - pattern tokens
* @returns {boolean} boolean indicating if a path matches
*
* @example
* var bool = matchesPattern( [ 'cart', 'items', 'eggs' ], [ 'cart', '**' ] );
* // returns true
*
* @example
* var bool = matchesPattern( [ 'cart' ], [ 'cart', '**' ] );
* // returns false
*/
function matchesPattern( tokens, pattern ) {
	var i;

	// A shorter path is above the pattern, so it also contains values which the pattern does not describe:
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
