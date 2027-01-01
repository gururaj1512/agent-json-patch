'use strict';

// MODULES //

var isForbiddenKey = require( './is_forbidden_key.js' );
var parsePointer = require( './engine.js' ).parsePointer;


// MAIN //

/**
* Checks a path pattern, and splits it into tokens.
*
* ## Notes
*
* -   A pattern is a path from the `read`, `write` or `arrayKeys` option. It is a JSON Pointer (RFC 6901) which can contain two wildcards.
* -   `*` stands for any one segment. For example, `/cart/items/*` is any item.
* -   `**` stands for everything below a path, and can only be the last segment. For example, `/cart/**` is everything inside `/cart`.
* -   Wildcards stay in the result as the tokens `*` and `**`, because `matchesPattern` handles them.
* -   Patterns come from the developer, not from the model. Therefore, a wrong pattern throws, and the message shows it.
*
* @private
* @param {string} pattern - path pattern
* @throws {TypeError} must provide a string
* @throws {Error} must be empty or start with `/`
* @throws {Error} each `~` must be followed by `0` or `1`
* @throws {Error} must not contain `__proto__`, `constructor` or `prototype`
* @throws {Error} can only contain `**` at the end
* @returns {Array<string>} decoded tokens, or an empty array if the pattern is the whole document
*
* @example
* var tokens = parsePattern( '/cart/items/*' );
* // returns [ 'cart', 'items', '*' ]
*
* @example
* var tokens = parsePattern( '/cart/**' );
* // returns [ 'cart', '**' ]
*
* @example
* // `~1` stands for a `/` inside a key:
* var tokens = parsePattern( '/a~1b' );
* // returns [ 'a/b' ]
*
* @example
* // The whole document:
* var tokens = parsePattern( '' );
* // returns []
*/
function parsePattern( pattern ) {
	var tokens;
	var index;

	if ( typeof pattern !== 'string' ) {
		throw new TypeError( 'invalid option. Each path must be a string.' );
	}
	try {
		tokens = parsePointer( pattern );
	} catch {
		// Use our own message, so that it does not depend on the engine:
		throw new Error( 'invalid option. Path must be empty or start with `/`, and each `~` must be followed by `0` or `1`. Path: `' + pattern + '`.' );
	}
	if ( tokens.some( isForbiddenKey ) ) {
		throw new Error( 'invalid option. Path must not contain `__proto__`, `constructor` or `prototype`. Path: `' + pattern + '`.' );
	}
	index = tokens.indexOf( '**' );

	if ( index !== -1 && index !== tokens.length - 1 ) {
		throw new Error( 'invalid option. Path can only contain `**` at the end. Path: `' + pattern + '`.' );
	}
	return tokens;
}


// EXPORTS //

module.exports = parsePattern;
