'use strict';

// MODULES //

var AgentPatchError = require( './agent_patch_error.js' );
var parseOperation = require( './parse_operation.js' );
var runOperation = require( './run_operation.js' );
var runValidator = require( './run_validator.js' );
var parseOptions = require( './parse_options.js' );
var checkLists = require( './check_lists.js' );
var checkState = require( './check_state.js' );


// FUNCTIONS //

/**
* Creates the result for a patch which failed.
*
* @private
* @param {Array<AgentPatchError>} errors - reasons
* @param {(NonNegativeInteger|null)} index - position of the failed operation, or `null` if there is none
* @returns {Object} result
*
* @example
* var reasons = [ new AgentPatchError( 'NOT_FOUND', '/a', 'this path does not exist' ) ];
* var result = createFailure( reasons, 1 );
*
* var errors = result.errors;
* // returns [ { 'code': 'NOT_FOUND', 'operation': 1, 'path': '/a', 'message': 'this path does not exist' } ]
*/
function createFailure( errors, index ) {
	var out;
	var i;

	out = [];

	for ( i = 0; i < errors.length; i++ ) {
		out.push({
			'code': errors[ i ].code,
			'operation': index,
			'path': errors[ i ].path,
			'message': errors[ i ].message
		});
	}
	return {
		'ok': false,
		'errors': out
	};
}


// MAIN //

/**
* Applies a patch from a model completely or not at all, if the model may do everything in it.
*
* ## Notes
*
* -   Does not change the state or the patch.
* -   Returns an error if the patch fails, and throws only if the state or the options are wrong.
*
* @param {*} state - JSON state
* @param {Array<Object>} patch - JSON Patch, with IDs in its paths
* @param {Object} options - options
* @param {Array<string>} [options.read=[]] - paths the model may read
* @param {Array<string>} [options.write=[]] - paths the model may change
* @param {Object} [options.arrayKeys={}] - path of each ID-based list, mapped to the name of its ID field
* @param {NonNegativeInteger} [options.maxCopiedValues=10000] - number of JSON values which `copy` may add in one patch
* @param {Function} [options.validate] - function which gets the new state, and returns an array of problems with a `path` and a `message`
* @param {number} [options.baseVersion] - version which the model read
* @param {number} [options.currentVersion] - version of `state`, which must be the same
* @throws {TypeError} must provide valid options
* @throws {TypeError} validator must return an array of problems
* @throws {Error} each path in the options must be a valid pattern
* @throws {AgentPatchError} state must be JSON, and at most 1,000 levels deep
* @throws {AgentPatchError} every item of an ID-based list must have a valid and unique ID
* @returns {Object} result with `ok`, and either `state` and `undo`, or `errors`
*
* @example
* var patch = [
*     {
*         'op': 'replace',
*         'path': '/items/eggs/qty',
*         'value': 12
*     }
* ];
* var options = {
*     'write': [ '/items/**' ],
*     'arrayKeys': {
*         '/items': 'id'
*     }
* };
* var state = {
*     'items': [
*         {
*             'id': 'eggs',
*             'qty': 6
*         }
*     ]
* };
* var result = safeApply( state, patch, options );
*
* var newState = result.state;
* // returns { 'items': [ { 'id': 'eggs', 'qty': 12 } ] }
*/
function safeApply( state, patch, options ) {
	var operations;
	var available;
	var errors;
	var undo;
	var out;
	var i;

	options = parseOptions( options );
	checkState( state, [] );
	checkLists( state, [], options.lists );

	if ( options.isStale ) {
		return createFailure( [ new AgentPatchError( 'STALE_VERSION', null, 'the state changed after you read it. Write a new patch for the new state' ) ], null );
	}
	if ( !Array.isArray( patch ) ) {
		return createFailure( [ new AgentPatchError( 'INVALID_PATCH', null, 'patch must be an array of operations' ) ], null );
	}
	available = options.maxCopiedValues;
	operations = [];
	undo = [];

	// If an operation fails, `i` is its position:
	try {
		for ( i = 0; i < patch.length; i++ ) {
			operations.push( parseOperation( patch[ i ] ) );
		}

		for ( i = 0; i < operations.length; i++ ) {
			out = runOperation( state, operations[ i ], options, available );
			available -= out.copied;
			state = out.state;
			undo.push( out.undo );
		}
	} catch ( error ) {
		// Do not hide an error which is not about the patch, such as a bug:
		if ( !( error instanceof AgentPatchError ) ) {
			throw error;
		}
		return createFailure( [ error ], i );
	}
	if ( options.validate !== null ) {
		errors = runValidator( state, options );

		if ( errors.length > 0 ) {
			return createFailure( errors, null );
		}
	}
	return {
		'ok': true,
		'state': state,

		// Undo the last operation first:
		'undo': undo.reverse().flat()
	};
}


// EXPORTS //

module.exports = safeApply;
