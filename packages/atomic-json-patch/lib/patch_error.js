'use strict';

// MAIN //

/**
* Creates the error used for everything that can go wrong in this package.
*
* ## Notes
*
* -   The error has a `name`, which is always `PatchError`, and the three arguments as `code`, `path` and `message`.
* -   Messages must not include values from a document or patch, as an agent may read them.
*
* @private
* @constructor
* @param {string} code - error code, such as `NOT_FOUND`
* @param {(string|null)} path - JSON Pointer which failed, or `null` if there is none
* @param {string} message - short reason
* @returns {PatchError} error
*
* @example
* var error = new PatchError( 'NOT_FOUND', '/tags/5', 'array position is out of range' );
*
* var str = error.toString();
* // returns 'PatchError: array position is out of range'
*/
function PatchError( code, path, message ) {
	this.code = code;
	this.path = path;
	this.message = message;

	// Record where the error was created, without this function itself:
	Error.captureStackTrace( this, PatchError );
}

// Inherit from `Error`, so that `error instanceof Error` is true:
PatchError.prototype = Object.create( Error.prototype );
PatchError.prototype.constructor = PatchError;
PatchError.prototype.name = 'PatchError';


// EXPORTS //

module.exports = PatchError;
