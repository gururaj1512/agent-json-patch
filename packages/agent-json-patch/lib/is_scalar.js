'use strict';

// MAIN //

/**
* Tests if a value is a JSON value which has nothing inside.
*
* @private
* @param {*} value - value to test
* @returns {boolean} boolean indicating if a value is a string, a finite number, a boolean or `null`
*
* @example
* var bool = isScalar( 'a' );
* // returns true
*
* bool = isScalar( [] );
* // returns false
*/
function isScalar( value ) {
	return value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite( value );
}


// EXPORTS //

module.exports = isScalar;
