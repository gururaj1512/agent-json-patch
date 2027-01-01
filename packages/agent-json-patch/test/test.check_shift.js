'use strict';

// MODULES //

var apply = require( 'atomic-json-patch' ).apply;
var tape = require( 'tape' );
var parseOptions = require( './../lib/parse_options.js' );
var checkShift = require( './../lib/check_shift.js' );
var createView = require( './../lib/create_view.js' );


// FUNCTIONS //

/**
* Tests if adding or removing a value is refused.
*
* @private
* @param {Array<string>} tokens - path tokens of the value
* @param {*} parent - object or array which holds the value
* @param {Object} options - options
* @returns {boolean} boolean indicating if the function throws a `WRITE_DENIED` error
*/
function isRefused( tokens, parent, options ) {
	try {
		checkShift( tokens, parent, parseOptions( options ) );
	} catch ( error ) {
		return error.code === 'WRITE_DENIED';
	}
	return false;
}


// TESTS //

tape( 'checkShift: main export is a function', function test( t ) {
	t.strictEqual( typeof checkShift, 'function', 'main export is a function' );
	t.end();
});

tape( 'checkShift: without the check, removing an item would reveal the next one', function test( t ) {
	var options;
	var state;

	options = {
		'read': [ '/notes/0' ],
		'write': [ '/notes/0' ]
	};
	state = {
		'notes': [ 'public', 'secret' ]
	};
	t.strictEqual( JSON.stringify( createView( state, options ) ).includes( 'secret' ), false, 'the item is hidden' );

	state = apply( state, [
		{
			'op': 'remove',
			'path': '/notes/0'
		}
	] ).document;

	t.strictEqual( JSON.stringify( createView( state, options ) ).includes( 'secret' ), true, 'the patch engine alone reveals it' );
	t.strictEqual( isRefused( [ 'notes', '0' ], [ 'public', 'secret' ], options ), true, 'the check refuses it' );
	t.end();
});

tape( 'checkShift: the function refuses every position if one is named', function test( t ) {
	var options;
	var tokens;
	var i;

	options = {
		'read': [ '/notes/1' ]
	};
	tokens = [ '0', '1', '2', '-' ];

	for ( i = 0; i < tokens.length; i++ ) {
		t.strictEqual( isRefused( [ 'notes', tokens[ i ] ], [ 'a', 'b' ], options ), true, tokens[ i ] );
	}
	t.end();
});

tape( 'checkShift: a position can be named in each option', function test( t ) {
	t.strictEqual( isRefused( [ 'notes', '0' ], [], {
		'read': [ '/notes/**', '/notes/10/text' ]
	}), true, '`read`' );

	t.strictEqual( isRefused( [ 'notes', '0' ], [], {
		'read': [ '/notes/**' ],
		'write': [ '/notes/0/**' ]
	}), true, '`write`' );

	t.strictEqual( isRefused( [ 'notes', '0' ], [], {
		'read': [ '/notes/**' ],
		'write': [ '/notes/**' ],
		'arrayKeys': {
			'/notes/0/tags': 'id'
		}
	}), true, '`arrayKeys`' );
	t.end();
});

tape( 'checkShift: the function accepts arrays without a named position', function test( t ) {
	var patterns;
	var i;

	patterns = [ '', '/notes', '/notes/*', '/notes/**', '/notes/*/text', '/notes/-', '/notes/01', '/notes/a1', '/notes/1a', '/other/0', '/notes/*/0' ];

	for ( i = 0; i < patterns.length; i++ ) {
		t.strictEqual( isRefused( [ 'notes', '0' ], [ 'a' ], {
			'read': [ patterns[ i ] ],
			'write': [ patterns[ i ] ]
		}), false, JSON.stringify( patterns[ i ] ) );
	}
	t.strictEqual( isRefused( [ 'notes', '0' ], [ 'a' ], {} ), false, 'no patterns' );
	t.end();
});

tape( 'checkShift: the function supports wildcards and arrays inside arrays', function test( t ) {
	var options = {
		'read': [ '/rows/*/0' ]
	};
	t.strictEqual( isRefused( [ 'rows', '5', '1' ], [ 'a' ], options ), true, 'inner array' );
	t.strictEqual( isRefused( [ 'rows', '5' ], [ [ 'a' ] ], options ), false, 'outer array' );
	t.strictEqual( isRefused( [ 'rows', '5', '1', '0' ], [ 'a' ], options ), false, 'array inside an item' );
	t.strictEqual( isRefused( [ '1' ], [ 'a' ], {
		'read': [ '/0' ]
	}), true, 'the state is an array' );
	t.end();
});

tape( 'checkShift: the function accepts parents which are not arrays', function test( t ) {
	var options;
	var values;
	var i;

	options = {
		'read': [ '/users/0' ]
	};
	values = [ {}, null, 'abc', 5, void 0 ];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isRefused( [ 'users', '0' ], values[ i ], options ), false, String( values[ i ] ) );
	}
	t.strictEqual( isRefused( [], void 0, options ), false, 'the whole state has no parent' );
	t.end();
});

tape( 'checkShift: the function accepts ID-based lists, as their permissions follow the ID', function test( t ) {
	t.strictEqual( isRefused( [ 'items', '10' ], [], {
		'read': [ '/items/10' ],
		'arrayKeys': {
			'/items': 'id'
		}
	}), false, 'the ID looks like a position' );
	t.end();
});

tape( 'checkShift: the error says what is possible', function test( t ) {
	t.throws( checkShift.bind( null, [ 'a/b', '0' ], [ 'secret' ], parseOptions({
		'read': [ '/a~1b/0' ]
	}) ), {
		'name': 'AgentPatchError',
		'code': 'WRITE_DENIED',
		'path': '/a~1b/0',
		'message': 'you may not add or remove items in this array, only replace them'
	}, 'throws the expected error' );
	t.end();
});
