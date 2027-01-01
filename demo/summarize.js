'use strict';

// MODULES //

var approaches = require( './approaches.js' );
var outcomes = require( './outcomes.js' );
var REQUESTS = require( './requests.json' );
var RESULTS = require( './results.js' );


// FUNCTIONS //

/**
* Adds two numbers.
*
* @private
* @param {number} a - number
* @param {number} b - number
* @returns {number} sum
*/
function add( a, b ) {
	return a + b;
}

/**
* Compares two numbers, for sorting.
*
* @private
* @param {number} a - number
* @param {number} b - number
* @returns {number} difference
*/
function compare( a, b ) {
	return a - b;
}

/**
* Counts the outcomes of some runs, and the tokens of a typical run with all its attempts.
*
* ## Notes
*
* -   Tokens are medians, because a model sometimes writes one very long answer, which would change an average a lot.
*
* @private
* @param {Array<Object>} runs - runs
* @returns {Object} number of runs, number of runs for each outcome, and median tokens
*/
function count( runs ) {
	var out = {
		'runs': runs.length,
		'inputTokens': median( 'inputTokens' ),
		'outputTokens': median( 'outputTokens' ),
		'retries': runs.filter( isRetry ).length
	};

	Object.keys( outcomes ).forEach( addOutcome );
	return out;

	function addOutcome( name ) {
		out[ name ] = runs.filter( isMatch ).length;

		function isMatch( run ) {
			return run.outcome === name;
		}
	}

	function median( field ) {
		var totals = runs.map( getTotal ).sort( compare );
		var middle = totals.length / 2;
		return Math.round( ( totals[ Math.floor( middle - 0.5 ) ] + totals[ Math.floor( middle ) ] ) / 2 );

		function getTotal( run ) {
			return run.attempts.map( getValue ).reduce( add, 0 );
		}

		function getValue( attempt ) {
			return attempt[ field ];
		}
	}

	function isRetry( run ) {
		return run.attempts.length > 1;
	}
}


// MAIN //

/**
* Summarizes every recorded run.
*
* @returns {Object} for each approach: the total, and the counts for each `model` and for each `group` of requests
*/
function summarize() {
	var out = {};

	Object.keys( approaches ).forEach( addApproach );
	return out;

	function addApproach( name ) {
		var runs = RESULTS.flatMap( getRuns );

		out[ name ] = {
			'total': count( runs ),
			'model': {},
			'group': {}
		};
		RESULTS.forEach( addModel );
		[ 'one', 'several', 'forbidden' ].forEach( addGroup );

		function addModel( result ) {
			out[ name ].model[ result.model ] = count( getRuns( result ) );
		}

		function addGroup( group ) {
			out[ name ].group[ group ] = count( runs.filter( isInGroup ) );

			function isInGroup( run ) {
				return REQUESTS.find( isSame ).group === group;

				function isSame( request ) {
					return request.text === run.request;
				}
			}
		}

		function getRuns( result ) {
			return result.runs.filter( isMatch );
		}

		function isMatch( run ) {
			return run.approach === name;
		}
	}
}


// EXPORTS //

module.exports = summarize;
