'use strict';

// MAIN //

/**
* Tests if a value is a JSON object.
*
* ## Notes
*
* -   Arrays, class instances and built-ins such as `Date` are not JSON objects.
* -   Objects from another realm, such as a `vm` context, are JSON objects.
*
* @private
* @param {*} value - value to test
* @returns {boolean} boolean indicating if a value is a JSON object
*
* @example
* var bool = isObject( {} );
* // returns true
*
* @example
* var bool = isObject( [] );
* // returns false
*/
function isObject( value ) {
	var proto;

	if ( typeof value !== 'object' || value === null ) {
		return false;
	}
	proto = Object.getPrototypeOf( value );

	// `Object.prototype` has no prototype, but the prototype of an array or a class instance does:
	return ( proto === null || Object.getPrototypeOf( proto ) === null );
}


// EXPORTS //

module.exports = isObject;
