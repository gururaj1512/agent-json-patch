'use strict';

// MODULES //

var notFoundError = require( './not_found_error.js' );
var formatPointer = require( './format_pointer.js' );
var copyPath = require( './copy_path.js' );
var hasToken = require( './has_token.js' );


// FUNCTIONS //

/**
* Inserts a value into an array.
*
* @private
* @param {Array} arr - array to change
* @param {Array<string>} tokens - reference tokens of the new item
* @param {*} value - value to insert
* @throws {PatchError} position must exist, or be the end of the array
* @returns {Object} operation which undoes the change
*
* @example
* var undo = addItem( [ 'a', 'c' ], [ '1' ], 'b' );
* // returns { 'op': 'remove', 'path': '/1' }
*/
function addItem( arr, tokens, value ) {
	var token;
	var end;

	token = tokens[ tokens.length - 1 ];
	end = String( arr.length );

	if ( token === '-' ) {
		token = end;
	}
	if ( token !== end && !hasToken( arr, token ) ) {
		throw notFoundError( arr, tokens, tokens.length - 1 );
	}
	arr.splice( Number( token ), 0, value );

	// Use the real position, as nothing can be removed at `-`:
	return {
		'op': 'remove',
		'path': formatPointer( tokens.slice( 0, -1 ).concat( token ) )
	};
}

/**
* Sets a property of an object.
*
* @private
* @param {Object} obj - object to change
* @param {Array<string>} tokens - reference tokens of the property
* @param {*} value - value to set
* @returns {Object} operation which undoes the change
*
* @example
* var undo = addProperty( {}, [ 'a' ], 1 );
* // returns { 'op': 'remove', 'path': '/a' }
*/
function addProperty( obj, tokens, value ) {
	var token;
	var undo;

	token = tokens[ tokens.length - 1 ];

	if ( hasToken( obj, token ) ) {
		undo = {
			'op': 'replace',
			'path': formatPointer( tokens ),
			'value': obj[ token ]
		};
	} else {
		undo = {
			'op': 'remove',
			'path': formatPointer( tokens )
		};
	}
	obj[ token ] = value;
	return undo;
}


// MAIN //

/**
* Adds a value to a document (RFC 6902, section 4.1).
*
* ## Notes
*
* -   Does not copy the value, so copy it first if it comes from a patch.
* -   Tokens must not be `__proto__`, `constructor` or `prototype`.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} tokens - reference tokens
* @param {*} value - value to add
* @throws {PatchError} parent must exist and be an array or object
* @throws {PatchError} array position must exist, or be the end of the array
* @returns {Object} new document (`document`), and operations which undo the change (`undo`)
*
* @example
* var result = add( [ 'a', 'c' ], [ '1' ], 'b' );
*
* var document = result.document;
* // returns [ 'a', 'b', 'c' ]
*/
function add( document, tokens, value ) {
	var copy;
	var undo;

	// No tokens means the whole document:
	if ( tokens.length === 0 ) {
		undo = {
			'op': 'replace',
			'path': '',
			'value': document
		};
		return {
			'document': value,
			'undo': [ undo ]
		};
	}
	copy = copyPath( document, tokens );

	if ( Array.isArray( copy.parent ) ) {
		undo = addItem( copy.parent, tokens, value );
	} else {
		undo = addProperty( copy.parent, tokens, value );
	}
	return {
		'document': copy.document,
		'undo': [ undo ]
	};
}


// EXPORTS //

module.exports = add;
