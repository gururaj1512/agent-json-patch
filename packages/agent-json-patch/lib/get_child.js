'use strict';

// MAIN //

/**
* Returns the value of a property or array position.
*
* @private
* @param {*} container - value to read from
* @param {string} token - property key or array position
* @returns {*} value, or `undefined` if there is none
*
* @example
* var value = getChild( [ 'a', 'b' ], '1' );
* // returns 'b'
*
* value = getChild( null, '0' );
* // returns undefined
*/
function getChild( container, token ) {
	// Unlike `Object.hasOwn`, this is false for the `length` of an array, which is not JSON data:
	if ( typeof container === 'object' && container !== null && Object.prototype.propertyIsEnumerable.call( container, token ) ) {
		return container[ token ];
	}
}


// EXPORTS //

module.exports = getChild;
