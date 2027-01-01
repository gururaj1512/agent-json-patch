'use strict';

// MODULES //

var isObject = require( './is_object.js' );


// MAIN //

/**
* Tests if a value can be a JSON document.
*
* ## Notes
*
* -   `NaN` and `Infinity` are not JSON values.
* -   Does not search inside arrays and objects, as this would be slow for a large document.
*
* @private
* @param {*} value - value to test
* @returns {boolean} boolean indicating if a value can be a JSON document
*
* @example
* var bool = isDocument( [ 1, 2 ] );
* // returns true
*
* @example
* var bool = isDocument( new Date() );
* // returns false
*/
function isDocument( value ) {
	return (
		value === null ||
		typeof value === 'string' ||
		typeof value === 'boolean' ||
		Number.isFinite( value ) ||
		Array.isArray( value ) ||
		isObject( value )
	);
}


// EXPORTS //

module.exports = isDocument;
