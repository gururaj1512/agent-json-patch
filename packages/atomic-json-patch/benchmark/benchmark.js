'use strict';

/*
    Measures how long `apply` takes, for normal and for large patches.
    Run it with `npm run benchmark`.
*/

// MODULES //

var performance = require( 'perf_hooks' ).performance;
var parsePointer = require( './../lib' ).parsePointer;
var apply = require( './../lib' ).apply;


// VARIABLES //

// How long to repeat each benchmark, in milliseconds:
var DURATION = 500;


// FUNCTIONS //

/**
* Creates a document with a list of items.
*
* @private
* @param {NonNegativeInteger} length - number of items
* @returns {Object} document
*/
function createDocument( length ) {
	var items = [];
	var i;

	for ( i = 0; i < length; i++ ) {
		items.push( {
			'id': i,
			'qty': 1
		});
	}
	return {
		'title': 'Cart',
		'items': items
	};
}

/**
* Creates a patch with one operation for each number.
*
* @private
* @param {NonNegativeInteger} length - number of operations
* @param {string} op - operation name
* @param {Function} getPath - returns the path for a number
* @returns {Array<Object>} JSON Patch
*/
function createPatch( length, op, getPath ) {
	var patch = [];
	var i;

	for ( i = 0; i < length; i++ ) {
		patch.push( {
			'op': op,
			'path': getPath( i ),
			'value': i
		});
	}
	return patch;
}

/**
* Returns the path of the quantity of an item.
*
* @private
* @param {NonNegativeInteger} i - position
* @returns {string} JSON Pointer
*/
function quantityPath( i ) {
	return '/items/' + i + '/qty';
}

/**
* Returns the path after the last item.
*
* @private
* @returns {string} JSON Pointer
*/
function endPath() {
	return '/items/-';
}

/**
* Returns the path of a new property.
*
* @private
* @param {NonNegativeInteger} i - number
* @returns {string} JSON Pointer
*/
function propertyPath( i ) {
	return '/key' + i;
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
* Measures a patch.
*
* @private
* @param {string} name - benchmark name
* @param {*} document - JSON document
* @param {Array<Object>} patch - JSON Patch
*/
function benchmarkPatch( name, document, patch ) {
	benchmark( name, run );

	/**
	* Applies the patch.
	*
	* @private
	* @throws {Error} must apply the patch
	*/
	function run() {
		if ( !apply( document, patch ).ok ) {
			throw new Error( 'benchmark patch failed: ' + name );
		}
	}
}


// MAIN //

benchmark( 'parsePointer', parsePointer.bind( null, '/items/10/a~1b' ) );
benchmarkPatch( '1 change, list of 10 items', createDocument( 10 ), createPatch( 1, 'replace', quantityPath ) );
benchmarkPatch( '10 changes, list of 10 items', createDocument( 10 ), createPatch( 10, 'replace', quantityPath ) );
benchmarkPatch( '1 change, list of 10,000 items', createDocument( 10000 ), createPatch( 1, 'replace', quantityPath ) );
benchmarkPatch( '100 changes, list of 1,000 items', createDocument( 1000 ), createPatch( 100, 'replace', quantityPath ) );
benchmarkPatch( '1,000 changes, list of 1,000 items', createDocument( 1000 ), createPatch( 1000, 'replace', quantityPath ) );
benchmarkPatch( '10,000 changes, list of 10,000 items', createDocument( 10000 ), createPatch( 10000, 'replace', quantityPath ) );
benchmarkPatch( '10,000 new items', createDocument( 0 ), createPatch( 10000, 'add', endPath ) );
benchmarkPatch( '1,000 new properties', createDocument( 0 ), createPatch( 1000, 'add', propertyPath ) );
