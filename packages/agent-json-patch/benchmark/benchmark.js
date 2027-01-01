'use strict';

/*
    Measures how long `createView` and `safeApply` take, for small and for large states.
    Run it with `npm run benchmark`.
*/

// MODULES //

var performance = require( 'perf_hooks' ).performance;
var createView = require( './../lib' ).createView;
var safeApply = require( './../lib' ).safeApply;
var apply = require( 'atomic-json-patch' ).apply;


// VARIABLES //

// How long to repeat each benchmark, in milliseconds:
var DURATION = 500;

var OPTIONS = {
	'read': [ '/items/**' ],
	'write': [ '/items/*/qty' ],
	'arrayKeys': {
		'/items': 'id'
	}
};
var OPTIONS_WITH_VALIDATOR = Object.assign( {
	'validate': validate
}, OPTIONS );


// FUNCTIONS //

/**
* Accepts every state, so that only the work around the validator is measured.
*
* @private
* @returns {Array} empty array
*/
function validate() {
	return [];
}

/**
* Creates a state with a list of items.
*
* @private
* @param {NonNegativeInteger} length - number of items
* @returns {Object} state
*/
function createState( length ) {
	var items = [];
	var i;

	for ( i = 0; i < length; i++ ) {
		items.push({
			'id': 'item' + i,
			'qty': 1
		});
	}
	return {
		'title': 'Cart',
		'items': items
	};
}

/**
* Creates a patch which changes the quantity of the first items.
*
* @private
* @param {NonNegativeInteger} length - number of operations
* @param {string} prefix - text before the number of each item in its path
* @returns {Array<Object>} JSON Patch
*/
function createPatch( length, prefix ) {
	var patch = [];
	var i;

	for ( i = 0; i < length; i++ ) {
		patch.push({
			'op': 'replace',
			'path': '/items/' + prefix + i + '/qty',
			'value': 2
		});
	}
	return patch;
}

/**
* Repeats a function, and prints its average time.
*
* @private
* @param {string} name - benchmark name
* @param {Function} fcn - function to measure
*/
function benchmark( name, fcn ) {
	var elapsed;
	var count;
	var start;

	// Run once before measuring, so that the first slow call does not count:
	fcn();

	count = 0;
	start = performance.now();
	do {
		fcn();
		count += 1;
		elapsed = performance.now() - start;
	} while ( elapsed < DURATION );

	console.log( name.padEnd( 50 ) + ( elapsed / count ).toFixed( 4 ).padStart( 12 ) + ' ms' );
}

/**
* Measures each function for a number of changes in a list.
*
* @private
* @param {NonNegativeInteger} changes - number of changes
* @param {NonNegativeInteger} length - number of items
*/
function benchmarkList( changes, length ) {
	var positions = createPatch( changes, '' );
	var state = createState( length );
	var patch = createPatch( changes, 'item' );

	console.log( '\nChanges: ' + changes + ', items: ' + length );
	benchmark( 'createView', runView );
	benchmark( 'safeApply', runSafe.bind( null, OPTIONS ) );
	benchmark( 'safeApply with a validator', runSafe.bind( null, OPTIONS_WITH_VALIDATOR ) );
	benchmark( 'atomic-json-patch, without permissions or IDs', runPlain );

	/**
	* Creates the view.
	*
	* @private
	*/
	function runView() {
		createView( state, OPTIONS );
	}

	/**
	* Applies the patch with IDs.
	*
	* @private
	* @param {Object} options - options
	* @throws {Error} must apply the patch
	*/
	function runSafe( options ) {
		if ( !safeApply( state, patch, options ).ok ) {
			throw new Error( 'benchmark patch failed' );
		}
	}

	/**
	* Applies the same patch with positions.
	*
	* @private
	* @throws {Error} must apply the patch
	*/
	function runPlain() {
		if ( !apply( state, positions ).ok ) {
			throw new Error( 'benchmark patch failed' );
		}
	}
}


// MAIN //

benchmarkList( 1, 10 );
benchmarkList( 10, 10 );
benchmarkList( 1, 1000 );
benchmarkList( 100, 1000 );
benchmarkList( 1, 10000 );
