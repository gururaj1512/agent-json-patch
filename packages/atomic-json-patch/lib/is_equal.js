'use strict';

// MODULES //

var isObject = require( './is_object.js' );


// FUNCTIONS //

/**
* Returns the keys of an object, without undefined properties.
*
* @private
* @param {Object} obj - object
* @returns {Array<string>} keys
*
* @example
* var obj = {
*     'a': 1,
*     'b': void 0
* };
*
* var keys = definedKeys( obj );
* // returns [ 'a' ]
*/
function definedKeys( obj ) {
	return Object.keys( obj ).filter( isDefined );

	/**
	* Tests if a property is defined.
	*
	* @private
	* @param {string} key - property key
	* @returns {boolean} boolean indicating if a property is defined
	*
	* @example
	* // If `obj` is `{ 'a': 1, 'b': void 0 }`:
	* var bool = isDefined( 'b' );
	* // returns false
	*/
	function isDefined( key ) {
		return obj[ key ] !== void 0;
	}
}

/**
* Tests if two arrays have equal items in the same order.
*
* @private
* @param {Array} a - first array
* @param {Array} b - second array
* @returns {boolean} boolean indicating if the arrays are equal
*
* @example
* var bool = isEqualArray( [ 1, [ 2 ] ], [ 1, [ 2 ] ] );
* // returns true
*
* bool = isEqualArray( [ 1, 2 ], [ 2, 1 ] );
* // returns false
*/
function isEqualArray( a, b ) {
	var i;

	if ( a.length !== b.length ) {
		return false;
	}

	for ( i = 0; i < a.length; i++ ) {
		if ( !isEqual( a[ i ], b[ i ] ) ) {
			return false;
		}
	}
	return true;
}

/**
* Tests if two objects have equal properties in any order.
*
* ## Notes
*
* -   An undefined property counts as absent.
*
* @private
* @param {Object} a - first object
* @param {Object} b - second object
* @returns {boolean} boolean indicating if the objects are equal
*
* @example
* var a = {
*     'x': 1,
*     'y': 2
* };
* var b = {
*     'y': 2,
*     'x': 1
* };
*
* var bool = isEqualObject( a, b );
* // returns true
*
* bool = isEqualObject( a, {} );
* // returns false
*/
function isEqualObject( a, b ) {
	var keys;
	var key;
	var i;

	keys = definedKeys( a );
	if ( keys.length !== definedKeys( b ).length ) {
		return false;
	}

	for ( i = 0; i < keys.length; i++ ) {
		key = keys[ i ];

		// Without the first check, `b[ key ]` could find an inherited property, such as `__proto__`:
		if ( !Object.hasOwn( b, key ) || !isEqual( a[ key ], b[ key ] ) ) {
			return false;
		}
	}
	return true;
}


// MAIN //

/**
* Tests if two JSON values are equal (RFC 6902, section 4.6).
*
* ## Notes
*
* -   The order of array items matters, but the order of object keys does not.
* -   An undefined property counts as absent.
* -   Never goes deeper than the less nested value, so comparing with a copied patch value cannot overflow the call stack.
*
* @private
* @param {*} a - first value
* @param {*} b - second value
* @returns {boolean} boolean indicating if the values are equal
*
* @example
* var bool = isEqual( [ 1, 2 ], [ 1, 2 ] );
* // returns true
*
* @example
* var bool = isEqual( [ 1, 2 ], [ 2, 1 ] );
* // returns false
*/
function isEqual( a, b ) {
	if ( a === b ) {
		return true;
	}
	if ( Array.isArray( a ) && Array.isArray( b ) ) {
		return isEqualArray( a, b );
	}
	if ( isObject( a ) && isObject( b ) ) {
		return isEqualObject( a, b );
	}
	return false;
}


// EXPORTS //

module.exports = isEqual;
