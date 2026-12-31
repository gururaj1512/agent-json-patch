'use strict';

// MODULES //

var tape = require( 'tape' );
var parseOperation = require( './../lib/parse_operation.js' );
var PatchError = require( './../lib/patch_error.js' );


// TESTS //

tape( 'parseOperation: the function prepares operations which have a value', function test( t ) {
	var operation;
	var expected;
	var names;
	var i;

	names = [ 'add', 'replace', 'test' ];

	for ( i = 0; i < names.length; i++ ) {
		operation = {
			'op': names[ i ],
			'path': '/a~1b/0',
			'value': [ 1 ]
		};
		expected = {
			'op': names[ i ],
			'path': [ 'a/b', '0' ],
			'from': void 0,
			'value': [ 1 ]
		};
		t.deepEqual( parseOperation( operation ), expected, 'prepares ' + names[ i ] );
	}
	t.end();
});

tape( 'parseOperation: the function prepares operations which have a source', function test( t ) {
	var operation;
	var expected;
	var names;
	var i;

	names = [ 'move', 'copy' ];

	for ( i = 0; i < names.length; i++ ) {
		operation = {
			'op': names[ i ],
			'from': '/tags/0',
			'path': '/title'
		};
		expected = {
			'op': names[ i ],
			'path': [ 'title' ],
			'from': [ 'tags', '0' ],
			'value': void 0
		};
		t.deepEqual( parseOperation( operation ), expected, 'prepares ' + names[ i ] );
	}
	t.end();
});

tape( 'parseOperation: the function ignores fields which the operation does not use (RFC 6902, A.11)', function test( t ) {
	var operation;
	var expected;

	operation = {
		'op': 'remove',
		'path': '/a',
		'from': 'not a pointer',
		'value': NaN,
		'xyz': 123
	};
	expected = {
		'op': 'remove',
		'path': [ 'a' ],
		'from': void 0,
		'value': void 0
	};
	t.deepEqual( parseOperation( operation ), expected, 'returns expected value' );
	t.end();
});

tape( 'parseOperation: the function accepts `null` and other empty values', function test( t ) {
	var operation;
	var values;
	var i;

	values = [
		null,
		false,
		0,
		'',
		[],
		{}
	];

	for ( i = 0; i < values.length; i++ ) {
		operation = {
			'op': 'add',
			'path': '/a',
			'value': values[ i ]
		};
		t.deepEqual( parseOperation( operation ).value, values[ i ], 'accepts ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parseOperation: the function copies the value and does not change the operation', function test( t ) {
	var operation;
	var out;

	operation = Object.freeze( {
		'op': 'add',
		'path': '/a',
		'value': Object.freeze( [ 1 ] )
	});
	out = parseOperation( operation );
	out.value.push( 2 );

	t.deepEqual( operation.value, [ 1 ], 'does not share the value' );
	t.end();
});

tape( 'parseOperation: the function throws an error if not provided an object', function test( t ) {
	var expected;
	var values;
	var i;

	expected = new PatchError( 'INVALID_PATCH', null, 'operation must be an object' );
	values = [
		'add',
		5,
		null,
		void 0,
		[],
		new Map(),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseOperation.bind( null, values[ i ] ), expected, 'throws for value ' + i );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if `op` is not valid', function test( t ) {
	var operation;
	var expected;
	var values;
	var i;

	expected = new PatchError( 'INVALID_PATCH', null, '`op` must be `add`, `remove`, `replace`, `move`, `copy` or `test`' );
	values = [
		'spam',
		'Add',
		'',
		'constructor',
		null,
		5,
		[ 'add' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		operation = {
			'op': values[ i ],
			'path': '/a',
			'value': 1
		};
		t.throws( parseOperation.bind( null, operation ), expected, 'throws for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if a field is missing', function test( t ) {
	var operation;
	var expected;
	var values;
	var i;

	values = [
		[ 'add', 'op' ],
		[ 'add', 'path' ],
		[ 'add', 'value' ],
		[ 'replace', 'value' ],
		[ 'test', 'value' ],
		[ 'remove', 'path' ],
		[ 'move', 'from' ],
		[ 'copy', 'from' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		operation = {
			'op': values[ i ][ 0 ],
			'path': '/a',
			'from': '/b',
			'value': 1
		};
		expected = new PatchError( 'INVALID_PATCH', null, '`' + values[ i ][ 1 ] + '` is missing' );

		operation[ values[ i ][ 1 ] ] = void 0;
		t.throws( parseOperation.bind( null, operation ), expected, values[ i ].join( ' with undefined ' ) );

		delete operation[ values[ i ][ 1 ] ];
		t.throws( parseOperation.bind( null, operation ), expected, values[ i ].join( ' without ' ) );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if `path` or `from` is not a JSON Pointer', function test( t ) {
	var operation;
	var expected;

	operation = {
		'op': 'copy',
		'path': 'a',
		'from': '/b'
	};
	expected = new PatchError( 'INVALID_POINTER', 'a', 'pointer must be empty or start with `/`' );
	t.throws( parseOperation.bind( null, operation ), expected, 'path' );

	operation.path = '/a';
	operation.from = '/b~';
	expected = new PatchError( 'INVALID_POINTER', '/b~', 'each `~` in a pointer must be followed by `0` or `1`' );
	t.throws( parseOperation.bind( null, operation ), expected, 'from' );

	operation.from = null;
	expected = new PatchError( 'INVALID_POINTER', null, '`from` must be a string' );
	t.throws( parseOperation.bind( null, operation ), expected, '`from` is not a string' );

	operation.path = [ 'a' ];
	expected = new PatchError( 'INVALID_POINTER', null, '`path` must be a string' );
	t.throws( parseOperation.bind( null, operation ), expected, '`path` is not a string' );
	t.end();
});

tape( 'parseOperation: the function throws an error if `path` or `from` contains a forbidden key', function test( t ) {
	var operation;
	var expected;
	var message;
	var values;
	var i;

	message = 'path must not contain `__proto__`, `constructor` or `prototype`';
	values = [
		'/__proto__',
		'/__proto__/x',
		'/constructor',
		'/a/constructor/prototype/x',
		'/a/prototype'
	];

	for ( i = 0; i < values.length; i++ ) {
		expected = new PatchError( 'INVALID_PATCH', values[ i ], message );

		operation = {
			'op': 'copy',
			'path': values[ i ],
			'from': '/a'
		};
		t.throws( parseOperation.bind( null, operation ), expected, 'path is ' + values[ i ] );

		operation = {
			'op': 'copy',
			'path': '/a',
			'from': values[ i ]
		};
		t.throws( parseOperation.bind( null, operation ), expected, 'from is ' + values[ i ] );
	}
	t.end();
});

tape( 'parseOperation: the function accepts forbidden keys inside a value', function test( t ) {
	var operation;
	var out;

	operation = JSON.parse( '{"op":"add","path":"/a","value":{"__proto__":{"x":1},"constructor":1}}' );
	out = parseOperation( operation );

	t.deepEqual( Object.keys( out.value ), [ '__proto__', 'constructor' ], 'keeps them as ordinary data' );
	t.strictEqual( out.value.x, void 0, 'does not add an inherited property' );
	t.end();
});

tape( 'parseOperation: the function throws an error if the value is not JSON', function test( t ) {
	var operation;
	var expected;

	operation = {
		'op': 'add',
		'path': '/a',
		'value': [ NaN ]
	};
	expected = new PatchError( 'INVALID_PATCH', null, 'value contains `NaN` or `Infinity`' );
	t.throws( parseOperation.bind( null, operation ), expected, 'throws expected error' );
	t.end();
});

tape( 'parseOperation: the function throws an error if the whole document would be removed', function test( t ) {
	var operation;
	var expected;

	operation = {
		'op': 'remove',
		'path': ''
	};
	expected = new PatchError( 'INVALID_PATCH', '', 'the whole document cannot be removed' );
	t.throws( parseOperation.bind( null, operation ), expected, 'throws expected error' );

	operation = {
		'op': 'replace',
		'path': '',
		'value': 1
	};
	t.deepEqual( parseOperation( operation ).path, [], 'accepts replacing it' );
	t.end();
});

tape( 'parseOperation: the function throws an error if a value would be moved into itself (RFC 6902, section 4.4)', function test( t ) {
	var operation;
	var expected;
	var values;
	var i;

	values = [
		[ '/a', '/a/b' ],
		[ '/a', '/a/b/c' ],
		[ '/0', '/0/a~1b' ],
		[ '', '/a' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		operation = {
			'op': 'move',
			'from': values[ i ][ 0 ],
			'path': values[ i ][ 1 ]
		};
		expected = new PatchError( 'INVALID_PATCH', values[ i ][ 1 ], 'a value cannot be moved into itself' );
		t.throws( parseOperation.bind( null, operation ), expected, 'rejects ' + JSON.stringify( values[ i ] ) );

		operation.op = 'copy';
		t.strictEqual( parseOperation( operation ).op, 'copy', 'accepts copying ' + JSON.stringify( values[ i ] ) );
	}

	values = [
		[ '/a', '/a' ],
		[ '/a', '/ab' ],
		[ '/a', '/ab/c' ],
		[ '/a/b', '/a' ],
		[ '/a/b', '/a/c/d' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		operation = {
			'op': 'move',
			'from': values[ i ][ 0 ],
			'path': values[ i ][ 1 ]
		};
		t.strictEqual( parseOperation( operation ).op, 'move', 'accepts ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});
