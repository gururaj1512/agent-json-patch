'use strict';

// MODULES //

var tape = require( 'tape' );
var formatPointer = require( './../lib/format_pointer.js' );
var isEqual = require( './../lib/is_equal.js' );
var apply = require( './../lib/apply.js' );


// VARIABLES //

var NUM_PATCHES = 3000;
var NAMES = [ 'add', 'remove', 'replace', 'move', 'copy', 'test' ];

// Keys which are easy to confuse with array positions or need to be escaped:
var KEYS = [ 'a', 'b', '0', '1', '-', '', 'a/b', '~1' ];

// Changes with every random number, but always starts with the same value, so that a failure can be repeated:
var seed = 12345;


// FUNCTIONS //

/**
* Returns a random integer, from 0 up to a limit.
*
* @private
* @param {PositiveInteger} limit - limit, which is never returned itself
* @returns {NonNegativeInteger} random integer
*/
function random( limit ) {
	seed = ( ( seed * 48271 ) % 2147483647 );
	return seed % limit;
}

/**
* Returns a random item of an array.
*
* @private
* @param {Array} arr - array
* @returns {*} item
*/
function pick( arr ) {
	return arr[ random( arr.length ) ];
}

/**
* Returns a random JSON value.
*
* @private
* @param {NonNegativeInteger} depth - maximum number of nested arrays and objects
* @returns {*} JSON value
*/
function randomValue( depth ) {
	var type;
	var out;
	var i;

	type = random( ( depth > 0 ) ? 6 : 3 );
	if ( type === 0 ) {
		return pick( [ null, true, false, 'x' ] );
	}
	if ( type < 3 ) {
		return random( 3 );
	}
	out = ( type === 3 ) ? [] : {};

	for ( i = random( 4 ); i > 0; i-- ) {
		if ( type === 3 ) {
			out.push( randomValue( depth - 1 ) );
		} else {
			out[ pick( KEYS ) ] = randomValue( depth - 1 );
		}
	}
	return out;
}

/**
* Returns a random pointer, which often exists in a document.
*
* @private
* @param {*} document - JSON document
* @returns {string} JSON Pointer
*/
function randomPointer( document ) {
	var tokens;
	var value;
	var keys;

	tokens = [];
	value = document;

	while ( typeof value === 'object' && value !== null && random( 5 ) > 0 ) {
		keys = Object.keys( value );

		// Sometimes use a key which may not exist:
		if ( keys.length === 0 || random( 6 ) === 0 ) {
			tokens.push( pick( KEYS ) );
			break;
		}
		tokens.push( pick( keys ) );
		value = value[ tokens[ tokens.length - 1 ] ];
	}
	return formatPointer( tokens );
}

/**
* Returns a random patch.
*
* @private
* @param {*} document - JSON document
* @returns {Array<Object>} patch
*/
function randomPatch( document ) {
	var operation;
	var patch;
	var i;

	patch = [];

	for ( i = random( 5 ); i >= 0; i-- ) {
		operation = {
			'op': pick( NAMES ),
			'path': randomPointer( document ),
			'from': randomPointer( document ),
			'value': randomValue( 2 )
		};
		patch.push( operation );
	}
	return patch;
}

/**
* Applies the operations of a patch one at a time.
*
* @private
* @param {*} document - JSON document
* @param {Array<Object>} patch - JSON Patch
* @returns {*} document
*/
function applyOneByOne( document, patch ) {
	var i;

	for ( i = 0; i < patch.length; i++ ) {
		document = apply( document, [ patch[ i ] ] ).document;
	}
	return document;
}

/**
* Finds what is wrong with the result of a patch.
*
* @private
* @param {*} document - JSON document
* @param {Array<Object>} patch - JSON Patch
* @param {Object} result - result of the patch
* @returns {string} problem, or an empty string if there is none
*/
function findProblem( document, patch, result ) {
	var undone;
	var after;

	if ( !result.ok ) {
		return ( patch[ result.errors[ 0 ].operation ] ) ? '' : 'the error does not name an operation';
	}
	after = JSON.stringify( result.document );

	if ( JSON.stringify( applyOneByOne( document, patch ) ) !== after ) {
		return 'applying the operations one at a time gives another document';
	}
	undone = apply( result.document, result.undo );
	if ( !undone.ok || !isEqual( undone.document, document ) ) {
		return 'undo does not restore the document';
	}
	return '';
}


// TESTS //

tape( 'random: ' + NUM_PATCHES + ' random patches apply completely or not at all, and can be undone', function test( t ) {
	var document;
	var problem;
	var passed;
	var failed;
	var result;
	var patch;
	var text;
	var i;

	passed = 0;
	failed = 0;

	for ( i = 0; i < NUM_PATCHES; i++ ) {
		document = randomValue( 4 );
		patch = randomPatch( document );
		text = JSON.stringify( [ document, patch ] );

		result = apply( document, patch );
		problem = findProblem( document, patch, result );

		if ( JSON.stringify( [ document, patch ] ) !== text ) {
			problem = 'the document or the patch was changed';
		}
		if ( problem ) {
			t.fail( problem + ': ' + text );
		}
		if ( result.ok ) {
			passed += 1;
		} else {
			failed += 1;
		}
	}
	t.ok( passed > 500, 'applies many patches: ' + passed );
	t.ok( failed > 500, 'rejects many patches: ' + failed );
	t.end();
});
