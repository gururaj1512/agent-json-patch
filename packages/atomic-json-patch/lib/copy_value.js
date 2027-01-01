'use strict';

// MODULES //

var PatchError = require( './patch_error.js' );
var isObject = require( './is_object.js' );


// VARIABLES //

// Low enough to never overflow the call stack. It also stops values which contain themselves:
var MAX_DEPTH = 1000;


// FUNCTIONS //

/**
* Copies an array and everything inside it.
*
* @private
* @param {Array} arr - array to copy
* @param {PositiveInteger} depth - level of the array, counting from 1
* @throws {PatchError} numbers must be finite
* @throws {PatchError} must not have more than 1,000 nested arrays and objects
* @throws {PatchError} must contain only JSON values
* @returns {Array} copy
*
* @example
* var arr = copyArray( [ 1, [ 2 ] ], 1 );
* // returns [ 1, [ 2 ] ]
*/
function copyArray( arr, depth ) {
	var out;
	var i;

	out = [];

	for ( i = 0; i < arr.length; i++ ) {
		out.push( copy( arr[ i ], depth + 1 ) );
	}
	return out;
}

/**
* Copies an object and everything inside it.
*
* ## Notes
*
* -   Leaves out undefined properties, as in `JSON.stringify`.
* -   Keeps a `__proto__` key as ordinary data.
*
* @private
* @param {Object} obj - object to copy
* @param {PositiveInteger} depth - level of the object, counting from 1
* @throws {PatchError} numbers must be finite
* @throws {PatchError} must not have more than 1,000 nested arrays and objects
* @throws {PatchError} must contain only JSON values
* @returns {Object} copy
*
* @example
* var obj = {
*     'a': [ 1 ],
*     'b': void 0
* };
*
* var copy = copyObject( obj, 1 );
* // returns { 'a': [ 1 ] }
*/
function copyObject( obj, depth ) {
	var entries;
	var value;
	var keys;
	var i;

	entries = [];
	keys = Object.keys( obj );

	for ( i = 0; i < keys.length; i++ ) {
		value = obj[ keys[ i ] ];

		// An undefined property counts as absent, as in `JSON.stringify`:
		if ( value !== void 0 ) {
			entries.push( [ keys[ i ], copy( value, depth + 1 ) ] );
		}
	}

	// Unlike `out[ key ] = value`, this keeps a `__proto__` key as ordinary data:
	return Object.fromEntries( entries );
}

/**
* Copies a value at a given level.
*
* ## Notes
*
* -   Calls itself for every value inside an array or object, one level deeper each time.
* -   The limit on levels also stops values which contain themselves.
*
* @private
* @param {*} value - value to copy
* @param {PositiveInteger} depth - level of the value, counting from 1
* @throws {PatchError} numbers must be finite
* @throws {PatchError} must not have more than 1,000 nested arrays and objects
* @throws {PatchError} must contain only JSON values
* @returns {*} copy
*
* @example
* var value = copy( [ 1, 'a', null ], 1 );
* // returns [ 1, 'a', null ]
*/
function copy( value, depth ) {
	if ( value === null || typeof value === 'string' || typeof value === 'boolean' ) {
		return value;
	}
	if ( typeof value === 'number' ) {
		if ( Number.isFinite( value ) ) {
			return value;
		}
		throw new PatchError( 'INVALID_PATCH', null, 'value contains `NaN` or `Infinity`' );
	}
	if ( depth > MAX_DEPTH ) {
		throw new PatchError( 'INVALID_PATCH', null, 'value is more than 1,000 levels deep' );
	}
	if ( Array.isArray( value ) ) {
		return copyArray( value, depth );
	}
	if ( isObject( value ) ) {
		return copyObject( value, depth );
	}
	throw new PatchError( 'INVALID_PATCH', null, 'value contains something that is not JSON, such as `undefined` or a function' );
}


// MAIN //

/**
* Copies a JSON value.
*
* ## Notes
*
* -   Leaves out undefined properties of objects, as in `JSON.stringify`.
* -   The errors have no path, as this function does not know where the value will be added.
*
* @private
* @param {*} value - value to copy
* @throws {PatchError} numbers must be finite
* @throws {PatchError} must not have more than 1,000 nested arrays and objects
* @throws {PatchError} must contain only JSON values
* @returns {*} copy
*
* @example
* var value = copyValue( [ 1, [ 2 ] ] );
* // returns [ 1, [ 2 ] ]
*/
function copyValue( value ) {
	return copy( value, 1 );
}


// EXPORTS //

module.exports = copyValue;
