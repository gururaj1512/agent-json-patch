'use strict';

// MODULES //

var isObject = require( './is_object.js' );


// VARIABLES //

// Low enough to never overflow the call stack. It also stops values which contain themselves:
var MAX_DEPTH = 1000;


// FUNCTIONS //

/**
* Copies an array.
*
* @private
* @param {Array} arr - array to copy
* @param {PositiveInteger} depth - level of the array, counting from 1
* @returns {(Array|void)} copy, or `undefined` if an item is not JSON
*/
function copyArray( arr, depth ) {
	var item;
	var out;
	var i;

	out = [];

	for ( i = 0; i < arr.length; i++ ) {
		item = copy( arr[ i ], depth + 1 );
		if ( item === void 0 ) {
			return void 0;
		}
		out.push( item );
	}
	return out;
}

/**
* Copies an object.
*
* @private
* @param {Object} obj - object to copy
* @param {PositiveInteger} depth - level of the object, counting from 1
* @returns {(Object|void)} copy, or `undefined` if a property is not JSON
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
		if ( value === void 0 ) {
			continue;
		}
		value = copy( value, depth + 1 );
		if ( value === void 0 ) {
			return void 0;
		}
		entries.push( [ keys[ i ], value ] );
	}

	// Unlike `out[ key ] = value`, this keeps a `__proto__` key as ordinary data:
	return Object.fromEntries( entries );
}

/**
* Copies a value at a given level.
*
* @private
* @param {*} value - value to copy
* @param {PositiveInteger} depth - level of the value, counting from 1
* @returns {*} copy, or `undefined` if the value is not JSON
*/
function copy( value, depth ) {
	if ( value === null || typeof value === 'string' || typeof value === 'boolean' ) {
		return value;
	}
	if ( typeof value === 'number' ) {
		return ( Number.isFinite( value ) ) ? value : void 0;
	}
	if ( depth > MAX_DEPTH ) {
		return void 0;
	}
	if ( Array.isArray( value ) ) {
		return copyArray( value, depth );
	}
	if ( isObject( value ) ) {
		return copyObject( value, depth );
	}
	return void 0;
}


// MAIN //

/**
* Copies a JSON value.
*
* ## Notes
*
* -   Returns `undefined` if the value is not JSON, as `undefined` is never a JSON value.
* -   Rejects values with more than 1,000 nested arrays and objects.
*
* @private
* @param {*} value - value to copy
* @returns {*} copy, or `undefined` if the value is not JSON
*
* @example
* var value = copyValue( [ 1, [ 2 ] ] );
* // returns [ 1, [ 2 ] ]
*
* @example
* var value = copyValue( [ 1, NaN ] );
* // returns undefined
*/
function copyValue( value ) {
	return copy( value, 1 );
}


// EXPORTS //

module.exports = copyValue;
