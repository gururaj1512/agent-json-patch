'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var testValue = require( './../lib/test_value.js' );


// TESTS //

tape( 'testValue: the function accepts equal values (RFC 6902, A.8)', function test( t ) {
	var document;
	var result;

	document = {
		'baz': 'qux',
		'foo': [ 'a', 2, 'c' ]
	};

	result = testValue( document, [ 'baz' ], 'qux' );
	t.strictEqual( result.document, document, 'returns the same document' );
	t.deepEqual( result.undo, [], 'returns nothing to undo' );

	result = testValue( document, [ 'foo', '1' ], 2 );
	t.strictEqual( result.document, document, 'returns the same document' );
	t.deepEqual( result.undo, [], 'returns nothing to undo' );
	t.end();
});

tape( 'testValue: the function throws an error if the values are not equal (RFC 6902, A.9)', function test( t ) {
	var document;
	var expected;

	document = {
		'baz': 'qux'
	};
	expected = new PatchError( 'TEST_FAILED', '/baz', 'value is not equal to the expected value' );
	t.throws( testValue.bind( null, document, [ 'baz' ], 'bar' ), expected, 'throws expected error' );
	t.end();
});

tape( 'testValue: the function does not treat a string and a number as equal (RFC 6902, A.14 and A.15)', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'/': 9,
		'~1': 10
	};

	result = testValue( document, [ '~1' ], 10 );
	t.strictEqual( result.document, document, 'accepts the same number' );

	expected = new PatchError( 'TEST_FAILED', '/~01', 'value is not equal to the expected value' );
	t.throws( testValue.bind( null, document, [ '~1' ], '10' ), expected, 'rejects a string' );
	t.end();
});

tape( 'testValue: the function compares nested values', function test( t ) {
	var document;
	var expected;
	var result;
	var value;

	document = {
		'owner': {
			'name': 'Asha',
			'phones': [ 1, 2 ]
		}
	};
	value = {
		'phones': [ 1, 2 ],
		'name': 'Asha'
	};
	result = testValue( document, [ 'owner' ], value );
	t.strictEqual( result.document, document, 'ignores the order of keys' );

	value.phones = [ 2, 1 ];
	expected = new PatchError( 'TEST_FAILED', '/owner', 'value is not equal to the expected value' );
	t.throws( testValue.bind( null, document, [ 'owner' ], value ), expected, 'does not ignore the order of items' );
	t.end();
});

tape( 'testValue: the function can test the whole document', function test( t ) {
	var expected = new PatchError( 'TEST_FAILED', '', 'value is not equal to the expected value' );
	t.deepEqual( testValue( [ 1 ], [], [ 1 ] ).document, [ 1 ], 'accepts an equal document' );
	t.throws( testValue.bind( null, [ 1 ], [], [ 2 ] ), expected, 'rejects a different document' );
	t.end();
});

tape( 'testValue: the function treats a missing value differently from `null`', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'a': null
	};

	result = testValue( document, [ 'a' ], null );
	t.strictEqual( result.document, document, 'accepts null' );

	expected = new PatchError( 'NOT_FOUND', '/b', 'path does not exist' );
	t.throws( testValue.bind( null, document, [ 'b' ], null ), expected, 'missing property' );
	t.end();
});
