'use strict';

// MAIN //

/**
* Creates the error for everything which can be wrong in a patch or state.
*
* ## Notes
*
* -   Messages must not include values from the state, as the model may read them.
*
* @private
* @constructor
* @param {string} code - error code
* @param {(string|null)} path - JSON Pointer which failed, or `null` if there is none
* @param {string} message - short reason
* @returns {AgentPatchError} error
*
* @example
* var error = new AgentPatchError( 'NOT_FOUND', '/cart/items/eggs', 'no item has this ID' );
*
* var code = error.code;
* // returns 'NOT_FOUND'
*/
function AgentPatchError( code, path, message ) {
	this.code = code;
	this.path = path;
	this.message = message;

	// Record where the error was created, without this function itself:
	Error.captureStackTrace( this, AgentPatchError );
}

// Inherit from `Error`, so that `error instanceof Error` is true:
AgentPatchError.prototype = Object.create( Error.prototype );
AgentPatchError.prototype.constructor = AgentPatchError;
AgentPatchError.prototype.name = 'AgentPatchError';


// EXPORTS //

module.exports = AgentPatchError;
