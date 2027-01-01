'use strict';

// FUNCTIONS //

/**
* Writes line breaks as `\n` and `\r`.
*
* ## Notes
*
* -   A path or message can have text from a state or a validator. With a line break, it could look like another error.
*
* @private
* @param {string} text - text
* @returns {string} text on one line
*
* @example
* var line = toLine( 'a\nb' ).length;
* // returns 4
*/
function toLine( text ) {
	return text.replace( /\n/g, '\\n' ).replace( /\r/g, '\\r' );
}

/**
* Writes one error as text.
*
* @private
* @param {Object} error - error, from `safeApply`
* @throws {TypeError} error must be an object with a message
* @returns {string} text on one line
*
* @example
* var error = {
*     'code': 'NOT_FOUND',
*     'operation': 1,
*     'path': '/a',
*     'message': 'this path does not exist'
* };
*
* var line = formatError( error );
* // returns 'Operation 1 (/a): this path does not exist'
*/
function formatError( error ) {
	var message;
	var path;

	if ( typeof error !== 'object' || error === null || typeof error.message !== 'string' ) {
		throw new TypeError( 'invalid argument. Each error must be an object with a `message`.' );
	}
	message = toLine( error.message );
	path = null;

	if ( typeof error.path === 'string' ) {
		// An empty path would look like a mistake:
		path = ( error.path === '' ) ? 'whole state' : toLine( error.path );
	}
	if ( typeof error.operation === 'number' && path !== null ) {
		return 'Operation ' + error.operation + ' (' + path + '): ' + message;
	}
	if ( typeof error.operation === 'number' ) {
		return 'Operation ' + error.operation + ': ' + message;
	}
	if ( path !== null ) {
		return path + ': ' + message;
	}
	return message;
}


// MAIN //

/**
* Writes errors as text for the model, with one line for each error.
*
* @param {Array<Object>} errors - errors, from `safeApply`
* @throws {TypeError} must provide an array of errors
* @returns {string} text
*
* @example
* var errors = [
*     {
*         'code': 'VALIDATION_FAILED',
*         'operation': null,
*         'path': '/items/eggs/qty',
*         'message': 'must be a whole number'
*     }
* ];
*
* var text = formatErrors( errors );
* // returns '/items/eggs/qty: must be a whole number'
*/
function formatErrors( errors ) {
	if ( !Array.isArray( errors ) ) {
		throw new TypeError( 'invalid argument. First argument must be the `errors` array from `safeApply`.' );
	}
	return errors.map( formatError ).join( '\n' );
}


// EXPORTS //

module.exports = formatErrors;
