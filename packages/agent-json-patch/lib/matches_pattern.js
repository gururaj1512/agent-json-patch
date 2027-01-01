'use strict';

// MAIN //

/**
* Tests if a path is the one a pattern describes, or is below it.
*
* ## Notes
*
* -   In a pattern, `*` stands for any one segment, and `**` stands for everything below a path.
* -   Paths below also match, as granting a path grants the whole value at that path.
* -   For this reason, `**` can be handled like `*`. Both need one more segment, and everything below that segment matches anyway.
* -   Wildcards only work in the pattern. In a path, `*` is an ordinary key.
* -   Compares only the tokens. The path does not have to exist.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<string>} pattern - pattern tokens, from `parsePattern`
* @returns {boolean} boolean indicating if the path matches
*
* @example
* // `*` stands for `eggs`:
* var bool = matchesPattern( [ 'items', 'eggs', 'qty' ], [ 'items', '*', 'qty' ] );
* // returns true
*
* // The last segment is different:
* bool = matchesPattern( [ 'items', 'eggs', 'price' ], [ 'items', '*', 'qty' ] );
* // returns false
*
* @example
* // Everything below `/cart` matches:
* var bool = matchesPattern( [ 'cart', 'items', 'eggs' ], [ 'cart', '**' ] );
* // returns true
*
* // `/cart` itself does not:
* bool = matchesPattern( [ 'cart' ], [ 'cart', '**' ] );
* // returns false
*
* @example
* // Without a wildcard, paths below also match:
* var bool = matchesPattern( [ 'cart', 'items' ], [ 'cart' ] );
* // returns true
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
