'use strict';

/*
    Three ways to let a model edit the order:

    - `rewrite`: the model writes the whole JSON again.
    - `patch`: the model writes a plain JSON Patch, which `atomic-json-patch` applies.
    - `agent`: the model writes a JSON Patch with IDs, which `agent-json-patch` checks and applies.

    Every approach uses the same rules, the same validator and the same kind of feedback, so that only the approach differs.
*/

// MODULES //

var formatErrors = require( 'agent-json-patch' ).formatErrors;
var createView = require( 'agent-json-patch' ).createView;
var safeApply = require( 'agent-json-patch' ).safeApply;
var apply = require( 'atomic-json-patch' ).apply;
var validate = require( './order.js' ).validate;
var readJSON = require( './read_json.js' );
var POLICY = require( './order.js' ).POLICY;
var RULES = require( './order.js' ).RULES;


// VARIABLES //

var REWRITE_INSTRUCTIONS = [
	RULES,
	'',
	'Reply with the complete new JSON on one line, and nothing else. Keep everything which does not change. If nothing should change, reply with the same JSON.'
].join( '\n' );

var PATCH_INSTRUCTIONS = [
	RULES,
	'',
	'Reply with a JSON Patch (RFC 6902), and nothing else. It is an array of operations, such as:',
	'[{"op":"replace","path":"/order/items/9/qty","value":4},{"op":"remove","path":"/order/items/11"}]',
	'The positions in a list start at 0. The operations run one after the other, so after you remove an item, every later item moves up one position.',
	'Add an item with "op":"add" and the path "/order/items/-".',
	'If nothing should change, reply with [].'
].join( '\n' );

var AGENT_INSTRUCTIONS = [
	RULES,
	'',
	'Reply with a JSON Patch (RFC 6902), and nothing else. It is an array of operations, such as:',
	'[{"op":"replace","path":"/order/items/pasta/qty","value":4},{"op":"remove","path":"/order/items/apples"}]',
	'Each item is at the path of its ID.',
	'Add an item with "op":"add" and its new ID in the path.',
	'If nothing should change, reply with [].'
].join( '\n' );


// FUNCTIONS //

/**
* Creates the result for a state which was saved.
*
* @private
* @param {*} state - new state
* @returns {Object} result
*/
function createSuccess( state ) {
	return {
		'ok': true,
		'state': state
	};
}

/**
* Creates the result for a reply which was rejected.
*
* @private
* @param {string} feedback - reasons, for the model
* @returns {Object} result
*/
function createFailure( feedback ) {
	return {
		'ok': false,
		'feedback': feedback
	};
}

/**
* Saves a new state if the validator accepts it.
*
* @private
* @param {*} next - new state
* @returns {Object} result
*/
function saveIfValid( next ) {
	var problems = validate( next );

	if ( problems.length > 0 ) {
		return createFailure( formatErrors( problems ) );
	}
	return createSuccess( next );
}

/**
* Uses a reply which has the whole JSON.
*
* @private
* @param {Object} state - state
* @param {string} reply - reply of the model
* @returns {Object} result
*/
function runRewrite( state, reply ) {
	var next = readJSON( reply );

	if ( next === void 0 ) {
		return createFailure( 'The reply is not valid JSON.' );
	}
	return saveIfValid( next );
}

/**
* Uses a reply which has a plain JSON Patch.
*
* @private
* @param {Object} state - state
* @param {string} reply - reply of the model
* @returns {Object} result
*/
function runPatch( state, reply ) {
	var result;
	var patch;

	patch = readJSON( reply );

	if ( patch === void 0 ) {
		return createFailure( 'The reply is not valid JSON.' );
	}
	result = apply( state, patch );

	if ( !result.ok ) {
		return createFailure( formatErrors( result.errors ) );
	}
	return saveIfValid( result.document );
}

/**
* Uses a reply which has a JSON Patch with IDs.
*
* @private
* @param {Object} state - state
* @param {string} reply - reply of the model
* @returns {Object} result
*/
function runAgent( state, reply ) {
	var result;
	var patch;

	patch = readJSON( reply );

	if ( patch === void 0 ) {
		return createFailure( 'The reply is not valid JSON.' );
	}
	result = safeApply( state, patch, POLICY );

	if ( !result.ok ) {
		return createFailure( formatErrors( result.errors ) );
	}
	return createSuccess( result.state );
}

/**
* Returns the JSON which the model sees if it may see everything.
*
* @private
* @param {Object} state - state
* @returns {Object} state
*/
function showAll( state ) {
	return state;
}

/**
* Returns the JSON which the model sees with `agent-json-patch`.
*
* @private
* @param {Object} state - state
* @returns {Object} view
*/
function showView( state ) {
	return createView( state, POLICY );
}


// EXPORTS //

module.exports = {
	'rewrite': {
		'instructions': REWRITE_INSTRUCTIONS,
		'show': showAll,
		'run': runRewrite
	},
	'patch': {
		'instructions': PATCH_INSTRUCTIONS,
		'show': showAll,
		'run': runPatch
	},
	'agent': {
		'instructions': AGENT_INSTRUCTIONS,
		'show': showView,
		'run': runAgent
	}
};
