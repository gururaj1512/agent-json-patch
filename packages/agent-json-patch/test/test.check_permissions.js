'use strict';

// MODULES //

var tape = require( 'tape' );
var checkPermissions = require( './../lib/check_permissions.js' );
var parseOperation = require( './../lib/parse_operation.js' );
var parseOptions = require( './../lib/parse_options.js' );


// VARIABLES //

var OPTIONS = parseOptions({
	'read': [ '/shared/**', '/public' ],
	'write': [ '/shared/**', '/inbox' ]
});

// One path for each combination of permissions:
var BOTH = '/shared/a';
var READ = '/public';
var WRITE = '/inbox';
var NONE = '/secret';


// FUNCTIONS //

/**
* Returns the result of the check.
*
* @private
* @param {string} op - name of the operation
* @param {string} path - value of `path`
* @param {(string|undefined)} from - value of `from`
* @param {Object} options - options, from `parseOptions`
* @returns {string} `ok`, or the code and path of the error
*/
function check( op, path, from, options ) {
	var operation = parseOperation({
		'op': op,
		'path': path,
		'from': from,
		'value': 1
	});
	try {
		checkPermissions( operation, options );
	} catch ( error ) {
		return error.code + ' ' + error.path;
	}
	return 'ok';
}


// TESTS //

tape( 'checkPermissions: `add`, `replace` and `remove` need write on `path`', function test( t ) {
	var ops;
	var i;

	ops = [ 'add', 'replace', 'remove' ];

	for ( i = 0; i < ops.length; i++ ) {
		t.strictEqual( check( ops[ i ], BOTH, void 0, OPTIONS ), 'ok', ops[ i ] + ' with read and write' );
		t.strictEqual( check( ops[ i ], WRITE, void 0, OPTIONS ), 'ok', ops[ i ] + ' with write' );
		t.strictEqual( check( ops[ i ], READ, void 0, OPTIONS ), 'WRITE_DENIED /public', ops[ i ] + ' with read' );
		t.strictEqual( check( ops[ i ], NONE, void 0, OPTIONS ), 'WRITE_DENIED /secret', ops[ i ] + ' with nothing' );
	}
	t.end();
});

tape( 'checkPermissions: `test` needs read on `path`', function test( t ) {
	t.strictEqual( check( 'test', BOTH, void 0, OPTIONS ), 'ok', 'read and write' );
	t.strictEqual( check( 'test', READ, void 0, OPTIONS ), 'ok', 'read' );
	t.strictEqual( check( 'test', WRITE, void 0, OPTIONS ), 'READ_DENIED /inbox', 'write, as it would reveal the value' );
	t.strictEqual( check( 'test', NONE, void 0, OPTIONS ), 'READ_DENIED /secret', 'nothing' );
	t.end();
});

tape( 'checkPermissions: `copy` needs read on `from`, and write on `path`', function test( t ) {
	t.strictEqual( check( 'copy', WRITE, READ, OPTIONS ), 'ok', 'read to write' );
	t.strictEqual( check( 'copy', BOTH, NONE, OPTIONS ), 'READ_DENIED /secret', 'denied `from`' );
	t.strictEqual( check( 'copy', BOTH, WRITE, OPTIONS ), 'READ_DENIED /inbox', '`from` with write only' );
	t.strictEqual( check( 'copy', READ, BOTH, OPTIONS ), 'WRITE_DENIED /public', '`path` with read only' );
	t.strictEqual( check( 'copy', BOTH, '', OPTIONS ), 'READ_DENIED ', '`from` is the whole state' );
	t.end();
});

tape( 'checkPermissions: `move` needs read and write on `from`, and write on `path`', function test( t ) {
	t.strictEqual( check( 'move', WRITE, BOTH, OPTIONS ), 'ok', 'both to write' );
	t.strictEqual( check( 'move', BOTH, READ, OPTIONS ), 'WRITE_DENIED /public', '`from` with read only' );
	t.strictEqual( check( 'move', BOTH, WRITE, OPTIONS ), 'READ_DENIED /inbox', '`from` with write only' );
	t.strictEqual( check( 'move', BOTH, NONE, OPTIONS ), 'READ_DENIED /secret', 'denied `from`' );
	t.strictEqual( check( 'move', READ, BOTH, OPTIONS ), 'WRITE_DENIED /public', '`path` with read only' );
	t.end();
});

tape( 'checkPermissions: a path above an allowed path is denied', function test( t ) {
	t.strictEqual( check( 'replace', '/shared', void 0, OPTIONS ), 'WRITE_DENIED /shared', 'parent' );
	t.strictEqual( check( 'replace', '', void 0, OPTIONS ), 'WRITE_DENIED ', 'whole state' );
	t.strictEqual( check( 'test', '/shared', void 0, OPTIONS ), 'READ_DENIED /shared', 'test' );
	t.end();
});

tape( 'checkPermissions: an escaped path cannot avoid the check', function test( t ) {
	t.strictEqual( check( 'add', '/shared~1a', void 0, OPTIONS ), 'WRITE_DENIED /shared~1a', 'escaped `/`' );
	t.strictEqual( check( 'add', '/*/a', void 0, OPTIONS ), 'WRITE_DENIED /*/a', 'wildcard' );
	t.strictEqual( check( 'add', '/Shared/a', void 0, OPTIONS ), 'WRITE_DENIED /Shared/a', 'other case' );
	t.end();
});

tape( 'checkPermissions: overwriting a list with IDs also needs read', function test( t ) {
	var options;
	var ops;
	var i;

	options = parseOptions({
		'read': [ '/cart/items/*/qty', '/source' ],
		'write': [ '/cart', '/source' ],
		'arrayKeys': {
			'/cart/items': 'id',
			'/cart/items/*/parts': 'id'
		}
	});
	ops = [ 'add', 'replace', 'copy', 'move' ];

	for ( i = 0; i < ops.length; i++ ) {
		t.strictEqual( check( ops[ i ], '/cart/items', '/source', options ), 'READ_DENIED /cart/items', ops[ i ] + ' on the list' );
		t.strictEqual( check( ops[ i ], '/cart', '/source', options ), 'READ_DENIED /cart', ops[ i ] + ' on an object which has the list' );
		t.strictEqual( check( ops[ i ], '/cart/items/eggs', '/source', options ), 'READ_DENIED /cart/items/eggs', ops[ i ] + ' on an item which can have a list' );
		t.strictEqual( check( ops[ i ], '/cart/items/eggs/qty', '/source', options ), 'ok', ops[ i ] + ' on a field of an item' );
		t.strictEqual( check( ops[ i ], '/cart/total', '/source', options ), 'ok', ops[ i ] + ' next to the list' );
	}
	t.strictEqual( check( 'remove', '/cart/items', void 0, options ), 'ok', '`remove` only needs write' );
	t.strictEqual( check( 'replace', '/cart/items/eggs/parts', void 0, options ), 'READ_DENIED /cart/items/eggs/parts', 'a list with no other list inside' );

	options.read.push( [ 'cart' ] );
	t.strictEqual( check( 'replace', '/cart/items', void 0, options ), 'ok', 'works with read and write' );
	t.end();
});

tape( 'checkPermissions: nothing is allowed by default', function test( t ) {
	var options = parseOptions( {} );
	t.strictEqual( check( 'add', '/a', void 0, options ), 'WRITE_DENIED /a', 'write' );
	t.strictEqual( check( 'test', '/a', void 0, options ), 'READ_DENIED /a', 'read' );
	t.end();
});

tape( 'checkPermissions: the message says what is allowed', function test( t ) {
	var operation = parseOperation({
		'op': 'remove',
		'path': '/user/role'
	});
	t.throws( checkPermissions.bind( null, operation, parseOptions({
		'write': [ '/cart/items/**', '/a~1b' ]
	}) ), {
		'name': 'AgentPatchError',
		'code': 'WRITE_DENIED',
		'path': '/user/role',
		'message': 'you may not write to this path. Allowed: /cart/items/**, /a~1b'
	}, 'lists the paths as they were written' );

	t.throws( checkPermissions.bind( null, operation, parseOptions( {} ) ), {
		'message': 'you may not write to this path. No path is allowed'
	}, 'says if there are none' );

	operation.op = 'test';
	t.throws( checkPermissions.bind( null, operation, parseOptions({
		'read': [ '/cart' ]
	}) ), {
		'message': 'you may not read this path. Allowed: /cart'
	}, 'read' );
	t.end();
});
