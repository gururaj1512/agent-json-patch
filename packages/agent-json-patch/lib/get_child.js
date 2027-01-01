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
	if ( typeof container === 'object' && container !== null && Object.hasOwn( container, token ) ) {
		return container[ token ];
	}
}


// EXPORTS //

module.exports = getChild;
