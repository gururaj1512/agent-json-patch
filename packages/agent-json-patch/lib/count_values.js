'use strict';

// MODULES //

var AgentPatchError = require( './agent_patch_error.js' );
var MAX_DEPTH = require( './max_depth.js' );
var isScalar = require( './is_scalar.js' );


// MAIN //

/**
* Counts the JSON values in a stored value, including the value itself.
*
* ## Notes
*
* -   Stops as soon as the count is above `max`, as counting a huge value would take too long.
*
* @private
* @param {*} value - value to count
* @param {NonNegativeInteger} depth - level which the value will have in the state, counting from 0
* @param {number} max - highest count which is allowed
* @throws {AgentPatchError} must not be more than 1,000 levels deep at its new place
* @returns {NonNegativeInteger} number of values, which is above `max` if there are too many
*
* @example
* var count = countValues( [ 'a', 'b' ], 0, 10 );
* // returns 3
*/
function countValues( value, depth, max ) {
	var values;
	var count;
	var i;

	if ( depth > MAX_DEPTH ) {
		throw new AgentPatchError( 'INVALID_PATCH', null, 'the state would be more than 1,000 levels deep' );
	}
	count = 1;

	if ( isScalar( value ) ) {
		return count;
	}
	values = Object.values( value );

	for ( i = 0; i < values.length && count <= max; i++ ) {
		// An undefined property counts as absent, as in `JSON.stringify`:
		if ( values[ i ] !== void 0 ) {
			count += countValues( values[ i ], depth + 1, max - count );
		}
	}
	return count;
}


// EXPORTS //

module.exports = countValues;
