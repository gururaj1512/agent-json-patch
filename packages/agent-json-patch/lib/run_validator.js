'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var parsePointer = require( './engine.js' ).parsePointer;
var hasPatternBelow = require( './has_pattern_below.js' );
var AgentPatchError = require( './agent_patch_error.js' );
var toModelPath = require( './to_model_path.js' );
var isAllowed = require( './is_allowed.js' );


// FUNCTIONS //

/**
* Returns the path of a problem as the model knows it.
*
* @private
* @param {*} state - state, with lists as arrays
* @param {string} path - JSON Pointer from the validator, with positions
* @param {Object} options - options, from `parseOptions`
* @throws {TypeError} path must be a valid JSON Pointer
* @returns {(string|null)} JSON Pointer with IDs, or `null` if the model may not know this path
*
* @example
* var options = {
*     'read': [ [ 'title' ] ],
*     'write': [],
*     'lists': []
* };
*
* var path = createPath( {}, '/title', options );
* // returns '/title'
*
* path = createPath( {}, '/owner', options );
* // returns null
*/
function createPath( state, path, options ) {
	var tokens;

	try {
		tokens = parsePointer( path );
	} catch {
		throw new TypeError( 'invalid result. Each `path` from `validate` must be a JSON Pointer.' );
	}
	tokens = toModelPath( state, tokens, options.lists );

	// A path can have IDs and keys from the state which the model cannot see:
	if ( isAllowed( tokens, options.read ) || hasPatternBelow( tokens, options.read ) || isAllowed( tokens, options.write ) ) {
		return formatPointer( tokens );
	}
	return null;
}


// MAIN //

/**
* Runs the validator of the developer on a new state.
*
* ## Notes
*
* -   The validator gets a full copy, as some validators change what they check.
*
* @private
* @param {*} state - new state, with lists as arrays
* @param {Object} options - options, from `parseOptions`
* @throws {TypeError} validator must return an array of problems, each with a `path` and a `message`
* @returns {Array<AgentPatchError>} one error for each problem
*
* @example
* function validate() {
*     return [
*         {
*             'path': '/qty',
*             'message': 'must be a whole number'
*         }
*     ];
* }
* var options = {
*     'read': [ [ 'qty' ] ],
*     'write': [],
*     'lists': [],
*     'validate': validate
* };
* var errors = runValidator( {}, options );
*
* var message = errors[ 0 ].message;
* // returns 'must be a whole number'
*/
function runValidator( state, options ) {
	var problems;
	var errors;
	var path;
	var i;

	problems = options.validate( JSON.parse( JSON.stringify( state ) ) );

	if ( !Array.isArray( problems ) ) {
		throw new TypeError( 'invalid result. `validate` must return an array of problems, and not a promise.' );
	}
	errors = [];

	for ( i = 0; i < problems.length; i++ ) {
		if ( typeof problems[ i ] !== 'object' || problems[ i ] === null || typeof problems[ i ].message !== 'string' ) {
			throw new TypeError( 'invalid result. Each problem from `validate` must be an object with a `path` and a `message`.' );
		}
		path = createPath( state, problems[ i ].path, options );
		errors.push( new AgentPatchError( 'VALIDATION_FAILED', path, problems[ i ].message ) );
	}
	return errors;
}


// EXPORTS //

module.exports = runValidator;
