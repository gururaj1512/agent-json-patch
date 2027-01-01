'use strict';

// MODULES //

var isForbiddenKey = require( './is_forbidden_key.js' );
var parsePointer = require( './engine.js' ).parsePointer;


// MAIN //

/**
* Splits a path pattern into tokens.
*
* ## Notes
*
* -   A pattern is a JSON Pointer (RFC 6901) which can contain two wildcards: `*` for one segment, and `**` at the end for everything below.
* -   Patterns come from the developer, not from the model. Therefore, a wrong pattern throws, and the message can show it.
*
* @private
* @param {string} pattern - path pattern
* @throws {TypeError} must provide a string
* @throws {Error} must provide a valid JSON Pointer
* @throws {Error} pattern must not contain a forbidden key
* @throws {Error} pattern can only contain `**` at the end
* @returns {Array<string>} tokens
*
* @example
* var tokens = parsePattern( '/cart/items/*' );
* // returns [ 'cart', 'items', '*' ]
*
* @example
* var tokens = parsePattern( '/cart/**' );
* // returns [ 'cart', '**' ]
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
