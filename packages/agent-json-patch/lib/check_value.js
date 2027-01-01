'use strict';

// MODULES //

var isForbiddenKey = require( './is_forbidden_key.js' );
var AgentPatchError = require( './agent_patch_error.js' );
var MAX_DEPTH = require( './max_depth.js' );
var isObject = require( './is_object.js' );
var isScalar = require( './is_scalar.js' );


// MAIN //

/**
* Checks that a value from a patch is JSON which is safe to add to a state.
*
* ## Notes
*
* -   The level of the path counts too. Otherwise, a patch could make a state too deep for `createView`.
*
* @private
* @param {*} value - value to check
* @param {NonNegativeInteger} depth - level of the value in the state, counting from 0
* @throws {AgentPatchError} must not be more than 1,000 levels deep
* @throws {AgentPatchError} must not contain a forbidden key
* @throws {AgentPatchError} must contain only JSON values
*
* @example
* checkValue( [ 'a', 1 ], 0 );
*/
function checkValue( value, depth ) {
	var keys;
	var i;

	if ( depth > MAX_DEPTH ) {
		throw new AgentPatchError( 'INVALID_PATCH', null, '`value` is more than 1,000 levels deep' );
	}
	if ( isScalar( value ) ) {
		return;
	}
	if ( Array.isArray( value ) ) {
		for ( i = 0; i < value.length; i++ ) {
			checkValue( value[ i ], depth + 1 );
		}
		return;
	}
	if ( !isObject( value ) ) {
		throw new AgentPatchError( 'INVALID_PATCH', null, '`value` must only contain JSON values' );
	}
	keys = Object.keys( value );

	for ( i = 0; i < keys.length; i++ ) {
		if ( isForbiddenKey( keys[ i ] ) ) {
			throw new AgentPatchError( 'INVALID_PATCH', null, '`value` must not contain the keys `__proto__`, `constructor` or `prototype`' );
		}

		// An undefined property counts as absent, as in `JSON.stringify`:
		if ( value[ keys[ i ] ] !== void 0 ) {
			checkValue( value[ keys[ i ] ], depth + 1 );
		}
	}
}


// EXPORTS //

module.exports = checkValue;
