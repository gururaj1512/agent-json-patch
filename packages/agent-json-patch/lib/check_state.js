'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var AgentPatchError = require( './agent_patch_error.js' );
var MAX_DEPTH = require( './max_depth.js' );
var isObject = require( './is_object.js' );
var isScalar = require( './is_scalar.js' );


// MAIN //

/**
* Checks that a state is JSON.
*
* ## Notes
*
* -   An undefined property counts as absent, as in `JSON.stringify`.
*
* @private
* @param {*} value - state, or a value inside it
* @param {Array<string>} tokens - path tokens of the value, with positions
* @throws {AgentPatchError} must contain only JSON values
* @throws {AgentPatchError} must not be more than 1,000 levels deep
*
* @example
* var state = {
*     'title': 'Chart'
* };
* checkState( state, [] );
*/
function checkState( value, tokens ) {
	var keys;
	var i;

	if ( tokens.length > MAX_DEPTH ) {
		throw new AgentPatchError( 'INVALID_STATE', null, 'state is more than 1,000 levels deep' );
	}
	if ( isScalar( value ) ) {
		return;
	}
	if ( !Array.isArray( value ) && !isObject( value ) ) {
		throw new AgentPatchError( 'INVALID_STATE', formatPointer( tokens ), 'state contains a value which is not JSON' );
	}
	keys = Object.keys( value );

	for ( i = 0; i < keys.length; i++ ) {
		if ( value[ keys[ i ] ] !== void 0 ) {
			checkState( value[ keys[ i ] ], tokens.concat( keys[ i ] ) );
		}
	}
}


// EXPORTS //

module.exports = checkState;
