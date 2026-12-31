'use strict';

/*
    Checks every rule of RFC 6901 (JSON Pointer) and RFC 6902 (JSON Patch), in the order of the RFCs.
    Documents and patches are written as JSON text, as in the RFCs.
*/

// MODULES //

var tape = require( 'tape' );
var formatPointer = require( './../lib' ).formatPointer;
var parsePointer = require( './../lib' ).parsePointer;
var getValue = require( './../lib' ).getValue;
var apply = require( './../lib' ).apply;


// VARIABLES //

// Document from RFC 6901, section 5:
var POINTER_DOCUMENT = '{"foo":["bar","baz"],"":0,"a/b":1,"c%d":2,"e^f":3,"g|h":4,"i\\\\j":5,"k\\"l":6," ":7,"m~n":8}';


// FUNCTIONS //

/**
* Checks that a patch gives the expected document.
*
* @private
* @param {Object} t - test object
* @param {string} document - JSON text of the document
* @param {string} patch - JSON text of the patch
* @param {string} expected - JSON text of the expected document
* @param {string} message - test message
*/
function passes( t, document, patch, expected, message ) {
	var result = apply( JSON.parse( document ), JSON.parse( patch ) );
	t.deepEqual( result.document, JSON.parse( expected ), message );
}

/**
* Checks that a patch fails.
*
* @private
* @param {Object} t - test object
* @param {string} document - JSON text of the document
* @param {string} patch - JSON text of the patch
* @param {string} code - expected error code
* @param {string} message - test message
*/
function fails( t, document, patch, code, message ) {
	var result = apply( JSON.parse( document ), JSON.parse( patch ) );
	t.strictEqual( result.ok, false, message );
	t.strictEqual( result.errors[ 0 ].code, code, message + ': returns expected code' );
}

/**
* Checks if a value of a document is equal to an expected value, by using a `test` operation.
*
* @private
* @param {Object} t - test object
* @param {string} actual - JSON text of the value in the document
* @param {string} expected - JSON text of the value in the patch
* @param {boolean} isEqual - whether the values are equal
*/
function compares( t, actual, expected, isEqual ) {
	var document = '{"a":' + actual + '}';
	var message = actual + ( ( isEqual ) ? ' equals ' : ' does not equal ' ) + expected;
	var patch = '[{"op":"test","path":"/a","value":' + expected + '}]';

	if ( isEqual ) {
		passes( t, document, patch, document, message );
	} else {
		fails( t, document, patch, 'TEST_FAILED', message );
	}
}


// TESTS: RFC 6901 //

tape( 'RFC 6901, section 3: a pointer is empty, or every token starts with `/`', function test( t ) {
	t.deepEqual( parsePointer( '' ), [], 'accepts an empty pointer' );
	t.deepEqual( parsePointer( '/' ), [ '' ], 'accepts an empty token' );
	t.deepEqual( parsePointer( '//a/' ), [ '', 'a', '' ], 'accepts several empty tokens' );
	fails( t, '{"a":1}', '[{"op":"remove","path":"a"}]', 'INVALID_POINTER', 'rejects a missing `/`' );
	fails( t, '{"a":1}', '[{"op":"remove","path":"#/a"}]', 'INVALID_POINTER', 'rejects a URI fragment (section 6), as RFC 6902 does not use it' );
	t.end();
});

tape( 'RFC 6901, section 3: `~` must be followed by `0` or `1`', function test( t ) {
	fails( t, '{"~":1}', '[{"op":"remove","path":"/~"}]', 'INVALID_POINTER', 'rejects `~` at the end' );
	fails( t, '{"~2":1}', '[{"op":"remove","path":"/~2"}]', 'INVALID_POINTER', 'rejects `~2`' );
	fails( t, '{"~a":1}', '[{"op":"remove","path":"/~a/b"}]', 'INVALID_POINTER', 'rejects `~a`' );
	t.end();
});

tape( 'RFC 6901, section 3: a token can contain any other character', function test( t ) {
	var tokens = [ '\u0000', '\n', ' ', '"', '\\', '%25', '#', '\u00e9', '\ud83d\ude00', '\uffff', '\udbff\udfff' ];
	t.deepEqual( parsePointer( formatPointer( tokens ) ), tokens, 'accepts control, special and Unicode characters' );
	t.end();
});

tape( 'RFC 6901, section 4: `~1` is decoded before `~0`', function test( t ) {
	t.deepEqual( parsePointer( '/~01' ), [ '~1' ], 'decodes `~01` as `~1`, not as `/`' );
	t.deepEqual( parsePointer( '/~10/~00/~11' ), [ '/0', '~0', '/1' ], 'decodes each escape once' );
	t.end();
});

tape( 'RFC 6901, section 4: keys are compared exactly', function test( t ) {
	fails( t, '{"\\u00e9":1}', '[{"op":"remove","path":"/e\\u0301"}]', 'NOT_FOUND', 'does not normalize Unicode' );
	fails( t, '{"a":1}', '[{"op":"remove","path":"/A"}]', 'NOT_FOUND', 'does not ignore case' );
	fails( t, '{"a":1}', '[{"op":"remove","path":"/a "}]', 'NOT_FOUND', 'does not ignore spaces' );
	passes( t, '{"01":1,"-":2}', '[{"op":"remove","path":"/01"},{"op":"remove","path":"/-"}]', '{}', 'treats `01` and `-` as ordinary object keys' );
	t.end();
});

tape( 'RFC 6901, section 4: an array position has only digits and no leading zeros', function test( t ) {
	passes( t, '[0,1,2,3,4,5,6,7,8,9,10]', '[{"op":"test","path":"/0","value":0},{"op":"test","path":"/10","value":10}]', '[0,1,2,3,4,5,6,7,8,9,10]', 'accepts `0` and `10`' );
	fails( t, '[1,2]', '[{"op":"remove","path":"/01"}]', 'NOT_FOUND', 'rejects a leading zero' );
	fails( t, '[1,2]', '[{"op":"remove","path":"/-1"}]', 'NOT_FOUND', 'rejects a negative number' );
	fails( t, '[1,2]', '[{"op":"remove","path":"/1e0"}]', 'NOT_FOUND', 'rejects an exponent' );
	fails( t, '[1,2]', '[{"op":"remove","path":"/a"}]', 'NOT_FOUND', 'rejects a name' );
	fails( t, '[1,2]', '[{"op":"remove","path":"/length"}]', 'NOT_FOUND', 'rejects `length`' );
	t.end();
});

tape( 'RFC 6901, section 4: `-` always refers to an item which does not exist', function test( t ) {
	fails( t, '[1]', '[{"op":"remove","path":"/-"}]', 'NOT_FOUND', 'cannot remove it' );
	fails( t, '[1]', '[{"op":"replace","path":"/-","value":2}]', 'NOT_FOUND', 'cannot replace it' );
	fails( t, '[1]', '[{"op":"test","path":"/-","value":1}]', 'NOT_FOUND', 'cannot test it' );
	fails( t, '[1]', '[{"op":"copy","from":"/-","path":"/0"}]', 'NOT_FOUND', 'cannot copy it' );
	fails( t, '[1]', '[{"op":"move","from":"/-","path":"/0"}]', 'NOT_FOUND', 'cannot move it' );
	fails( t, '[{}]', '[{"op":"add","path":"/-/a","value":1}]', 'NOT_FOUND', 'cannot add inside it' );
	t.end();
});

tape( 'RFC 6901, section 5: every example pointer refers to the expected value', function test( t ) {
	var expected;
	var pointers;
	var patch;
	var i;

	pointers = [ '', '/foo', '/foo/0', '/', '/a~1b', '/c%d', '/e^f', '/g|h', '/i\\j', '/k"l', '/ ', '/m~0n' ];
	expected = [ POINTER_DOCUMENT, '["bar","baz"]', '"bar"', '0', '1', '2', '3', '4', '5', '6', '7', '8' ];

	for ( i = 0; i < pointers.length; i++ ) {
		patch = '[{"op":"test","path":' + JSON.stringify( pointers[ i ] ) + ',"value":' + expected[ i ] + '}]';
		passes( t, POINTER_DOCUMENT, patch, POINTER_DOCUMENT, 'finds ' + JSON.stringify( pointers[ i ] ) );
		t.deepEqual( getValue( JSON.parse( POINTER_DOCUMENT ), pointers[ i ] ), JSON.parse( expected[ i ] ), 'reads ' + JSON.stringify( pointers[ i ] ) );
	}
	t.end();
});


// TESTS: RFC 6902 //

tape( 'RFC 6902, section 3: a patch is an array of operations, applied in order', function test( t ) {
	fails( t, '{}', '{"op":"add","path":"/a","value":1}', 'INVALID_PATCH', 'rejects a single operation' );
	fails( t, '{}', '["add"]', 'INVALID_PATCH', 'rejects an item which is not an object' );
	passes( t, '{}', '[]', '{}', 'accepts an empty patch' );
	passes( t, '{"a":1}', '[{"op":"move","from":"/a","path":"/b"},{"op":"copy","from":"/b","path":"/a"}]', '{"a":1,"b":1}', 'applies each operation to the result of the last one' );
	t.end();
});

tape( 'RFC 6902, section 4: an operation needs a known `op`', function test( t ) {
	fails( t, '{}', '[{"path":"/a","value":1}]', 'INVALID_PATCH', 'rejects a missing `op`' );
	fails( t, '{}', '[{"op":"append","path":"/a","value":1}]', 'INVALID_PATCH', 'rejects an unknown `op`' );
	fails( t, '{}', '[{"op":"Add","path":"/a","value":1}]', 'INVALID_PATCH', 'rejects a wrong case' );
	fails( t, '{}', '[{"op":["add"],"path":"/a","value":1}]', 'INVALID_PATCH', 'rejects an `op` which is not a string' );
	t.end();
});

tape( 'RFC 6902, section 4: an operation needs a `path` which is a JSON Pointer', function test( t ) {
	fails( t, '{}', '[{"op":"add","value":1}]', 'INVALID_PATCH', 'rejects a missing `path`' );
	fails( t, '{}', '[{"op":"add","path":null,"value":1}]', 'INVALID_POINTER', 'rejects a `path` which is not a string' );
	fails( t, '{}', '[{"op":"add","path":"a","value":1}]', 'INVALID_POINTER', 'rejects a `path` with a wrong syntax' );
	t.end();
});

tape( 'RFC 6902, section 4: other fields are ignored, and the order of fields does not matter', function test( t ) {
	passes( t, '{}', '[{"op":"add","path":"/a","value":1,"from":5,"xyz":123}]', '{"a":1}', 'ignores fields which `add` does not use' );
	passes( t, '{"a":1}', '[{"op":"remove","path":"/a","value":2,"from":"b"}]', '{}', 'ignores fields which `remove` does not use' );
	passes( t, '{"a":1}', '[{"op":"move","path":"/b","from":"/a","value":2}]', '{"b":1}', 'ignores fields which `move` does not use' );
	passes( t, '{}', '[{"value":1,"path":"/a","op":"add"}]', '{"a":1}', 'accepts any order' );
	t.end();
});

tape( 'RFC 6902, section 4.1: `add` inserts, sets or replaces a value', function test( t ) {
	passes( t, '{"a":1}', '[{"op":"add","path":"","value":[2]}]', '[2]', 'replaces the whole document' );
	passes( t, '{"a":1}', '[{"op":"add","path":"/b","value":null}]', '{"a":1,"b":null}', 'adds a property' );
	passes( t, '{"a":1}', '[{"op":"add","path":"/a","value":2}]', '{"a":2}', 'replaces a property' );
	passes( t, '[1,2]', '[{"op":"add","path":"/0","value":0}]', '[0,1,2]', 'inserts at the start' );
	passes( t, '[1,3]', '[{"op":"add","path":"/1","value":2}]', '[1,2,3]', 'moves later items to the right' );
	passes( t, '[1,2]', '[{"op":"add","path":"/2","value":3}]', '[1,2,3]', 'adds at the position after the last item' );
	passes( t, '[1,2]', '[{"op":"add","path":"/-","value":3}]', '[1,2,3]', 'adds at `-`' );
	passes( t, '[]', '[{"op":"add","path":"/0","value":1}]', '[1]', 'adds to an empty array' );
	t.end();
});

tape( 'RFC 6902, section 4.1: `add` fails if it cannot add the value', function test( t ) {
	fails( t, '{}', '[{"op":"add","path":"/a"}]', 'INVALID_PATCH', 'rejects a missing `value`' );
	fails( t, '[1,2]', '[{"op":"add","path":"/3","value":4}]', 'NOT_FOUND', 'rejects a position after the end' );
	fails( t, '{"q":{"bar":2}}', '[{"op":"add","path":"/a/b","value":1}]', 'NOT_FOUND', 'does not create a missing parent' );
	fails( t, '{"a":"text"}', '[{"op":"add","path":"/a/0","value":1}]', 'NOT_FOUND', 'does not add to a string' );
	t.end();
});

tape( 'RFC 6902, section 4.2: `remove` removes a value which exists', function test( t ) {
	passes( t, '{"a":null,"b":1}', '[{"op":"remove","path":"/a"}]', '{"b":1}', 'removes a property, even if it is null' );
	passes( t, '[1,2,3]', '[{"op":"remove","path":"/0"}]', '[2,3]', 'moves later items to the left' );
	fails( t, '{"b":1}', '[{"op":"remove","path":"/a"}]', 'NOT_FOUND', 'fails for a missing property' );
	fails( t, '[1]', '[{"op":"remove","path":"/1"}]', 'NOT_FOUND', 'fails for a missing position' );
	t.end();
});

tape( 'RFC 6902, section 4.3: `replace` replaces a value which exists', function test( t ) {
	passes( t, '{"a":[1,2]}', '[{"op":"replace","path":"/a/1","value":{"b":3}}]', '{"a":[1,{"b":3}]}', 'replaces an item' );
	passes( t, '{"a":null}', '[{"op":"replace","path":"/a","value":false}]', '{"a":false}', 'replaces null' );
	passes( t, '{"a":1}', '[{"op":"replace","path":"","value":"text"}]', '"text"', 'replaces the whole document' );
	fails( t, '{"a":1}', '[{"op":"replace","path":"/a"}]', 'INVALID_PATCH', 'rejects a missing `value`' );
	fails( t, '{"a":1}', '[{"op":"replace","path":"/b","value":1}]', 'NOT_FOUND', 'fails for a missing property' );
	fails( t, '[1]', '[{"op":"replace","path":"/1","value":1}]', 'NOT_FOUND', 'fails for a missing position' );
	t.end();
});

tape( 'RFC 6902, section 4.4: `move` removes a value and adds it at the new path', function test( t ) {
	passes( t, '{"a":1,"b":2}', '[{"op":"move","from":"/a","path":"/b"}]', '{"b":1}', 'replaces a property' );
	passes( t, '[1,2,3]', '[{"op":"move","from":"/0","path":"/2"}]', '[2,3,1]', 'uses the position after the item was removed' );
	passes( t, '{"a":{"b":1}}', '[{"op":"move","from":"/a/b","path":"/a"}]', '{"a":1}', 'can replace the parent' );
	passes( t, '{"a":1}', '[{"op":"move","from":"/a","path":"/a"}]', '{"a":1}', 'can move a value onto itself' );
	passes( t, '{"a":1,"ab":{}}', '[{"op":"move","from":"/a","path":"/ab/c"}]', '{"ab":{"c":1}}', 'accepts a parent whose name only starts the same' );
	fails( t, '{"a":1}', '[{"op":"move","path":"/b"}]', 'INVALID_PATCH', 'rejects a missing `from`' );
	fails( t, '{"a":1}', '[{"op":"move","from":"a","path":"/b"}]', 'INVALID_POINTER', 'rejects a `from` with a wrong syntax' );
	fails( t, '{"a":1}', '[{"op":"move","from":"/c","path":"/b"}]', 'NOT_FOUND', 'fails if `from` does not exist' );
	fails( t, '{"a":{"b":1}}', '[{"op":"move","from":"/a","path":"/a/b"}]', 'INVALID_PATCH', 'cannot move a value into itself' );
	fails( t, '[1,2]', '[{"op":"move","from":"/0","path":"/2"}]', 'NOT_FOUND', 'cannot move past the end' );
	t.end();
});

tape( 'RFC 6902, section 4.5: `copy` adds the value of `from` at the new path', function test( t ) {
	passes( t, '{"a":[1],"b":2}', '[{"op":"copy","from":"/a","path":"/b"}]', '{"a":[1],"b":[1]}', 'replaces a property' );
	passes( t, '[1,2]', '[{"op":"copy","from":"/1","path":"/0"}]', '[2,1,2]', 'inserts into an array' );
	passes( t, '{"a":1}', '[{"op":"copy","from":"","path":"/b"}]', '{"a":1,"b":{"a":1}}', 'can copy a value into itself' );
	passes( t, '{"a":[1]}', '[{"op":"copy","from":"/a","path":"/b"},{"op":"add","path":"/b/-","value":2}]', '{"a":[1],"b":[1,2]}', 'creates a separate value' );
	fails( t, '{"a":1}', '[{"op":"copy","path":"/b"}]', 'INVALID_PATCH', 'rejects a missing `from`' );
	fails( t, '{"a":1}', '[{"op":"copy","from":"/c","path":"/b"}]', 'NOT_FOUND', 'fails if `from` does not exist' );
	fails( t, '{"a":1}', '[{"op":"copy","from":"/a","path":"/b/c"}]', 'NOT_FOUND', 'does not create a missing parent' );
	t.end();
});

tape( 'RFC 6902, section 4.6: `test` compares values by their JSON type', function test( t ) {
	fails( t, '{"a":1}', '[{"op":"test","path":"/a"}]', 'INVALID_PATCH', 'rejects a missing `value`' );
	fails( t, '{"a":1}', '[{"op":"test","path":"/b","value":null}]', 'NOT_FOUND', 'fails if the path does not exist' );

	// Strings:
	compares( t, '"a\\u00e9"', '"a\u00e9"', true );
	compares( t, '"\\u00e9"', '"e\\u0301"', false );
	compares( t, '"a"', '"A"', false );
	compares( t, '""', '[]', false );

	// Numbers:
	compares( t, '1', '1.0', true );
	compares( t, '100', '1e2', true );
	compares( t, '0', '-0', true );
	compares( t, '10', '"10"', false );
	compares( t, '1', 'true', false );

	// Arrays:
	compares( t, '[1,[2]]', '[ 1, [ 2 ] ]', true );
	compares( t, '[1,2]', '[2,1]', false );
	compares( t, '[1,2]', '[1]', false );
	compares( t, '[1]', '[1,2]', false );
	compares( t, '["a"]', '{"0":"a"}', false );
	compares( t, '[]', '{}', false );

	// Objects:
	compares( t, '{"x":1,"y":{"z":2}}', '{"y":{"z":2},"x":1}', true );
	compares( t, '{"x":1}', '{"x":1,"y":2}', false );
	compares( t, '{"x":1,"y":2}', '{"x":1}', false );
	compares( t, '{"x":null}', '{"y":null}', false );

	// Literals:
	compares( t, 'null', 'null', true );
	compares( t, 'true', 'true', true );
	compares( t, 'null', 'false', false );
	compares( t, 'false', '0', false );
	compares( t, 'null', '{}', false );
	t.end();
});

tape( 'RFC 6902, section 5: a failed operation stops the patch and leaves the document unchanged', function test( t ) {
	var document;
	var result;
	var patch;

	document = JSON.parse( '{"a":{"b":{"c":"foo"}}}' );
	patch = JSON.parse( '[{"op":"replace","path":"/a/b/c","value":42},{"op":"test","path":"/a/b/c","value":"C"},{"op":"remove","path":"/x"}]' );
	result = apply( document, patch );

	t.strictEqual( result.ok, false, 'does not succeed' );
	t.strictEqual( result.errors.length, 1, 'stops at the first error' );
	t.strictEqual( result.errors[ 0 ].operation, 1, 'reports the operation which failed' );
	t.strictEqual( JSON.stringify( document ), '{"a":{"b":{"c":"foo"}}}', 'does not change the document' );
	t.end();
});

tape( 'RFC 6902, appendix A: every example gives the expected result', function test( t ) {
	passes( t, '{"foo":"bar"}', '[{"op":"add","path":"/baz","value":"qux"}]', '{"baz":"qux","foo":"bar"}', 'A.1' );
	passes( t, '{"foo":["bar","baz"]}', '[{"op":"add","path":"/foo/1","value":"qux"}]', '{"foo":["bar","qux","baz"]}', 'A.2' );
	passes( t, '{"baz":"qux","foo":"bar"}', '[{"op":"remove","path":"/baz"}]', '{"foo":"bar"}', 'A.3' );
	passes( t, '{"foo":["bar","qux","baz"]}', '[{"op":"remove","path":"/foo/1"}]', '{"foo":["bar","baz"]}', 'A.4' );
	passes( t, '{"baz":"qux","foo":"bar"}', '[{"op":"replace","path":"/baz","value":"boo"}]', '{"baz":"boo","foo":"bar"}', 'A.5' );
	passes( t, '{"foo":{"bar":"baz","waldo":"fred"},"qux":{"corge":"grault"}}', '[{"op":"move","from":"/foo/waldo","path":"/qux/thud"}]', '{"foo":{"bar":"baz"},"qux":{"corge":"grault","thud":"fred"}}', 'A.6' );
	passes( t, '{"foo":["all","grass","cows","eat"]}', '[{"op":"move","from":"/foo/1","path":"/foo/3"}]', '{"foo":["all","cows","eat","grass"]}', 'A.7' );
	passes( t, '{"baz":"qux","foo":["a",2,"c"]}', '[{"op":"test","path":"/baz","value":"qux"},{"op":"test","path":"/foo/1","value":2}]', '{"baz":"qux","foo":["a",2,"c"]}', 'A.8' );
	fails( t, '{"baz":"qux"}', '[{"op":"test","path":"/baz","value":"bar"}]', 'TEST_FAILED', 'A.9' );
	passes( t, '{"foo":"bar"}', '[{"op":"add","path":"/child","value":{"grandchild":{}}}]', '{"foo":"bar","child":{"grandchild":{}}}', 'A.10' );
	passes( t, '{"foo":"bar"}', '[{"op":"add","path":"/baz","value":"qux","xyz":123}]', '{"foo":"bar","baz":"qux"}', 'A.11' );
	fails( t, '{"foo":"bar"}', '[{"op":"add","path":"/baz/bat","value":"qux"}]', 'NOT_FOUND', 'A.12' );

	// A.13 has two `op` fields. `JSON.parse` keeps the last one, which is `remove`, so `apply` cannot see the first:
	fails( t, '{"foo":"bar"}', '[{"op":"add","path":"/baz","value":"qux","op":"remove"}]', 'NOT_FOUND', 'A.13' );

	passes( t, '{"/":9,"~1":10}', '[{"op":"test","path":"/~01","value":10}]', '{"/":9,"~1":10}', 'A.14' );
	fails( t, '{"/":9,"~1":10}', '[{"op":"test","path":"/~01","value":"10"}]', 'TEST_FAILED', 'A.15' );
	passes( t, '{"foo":["bar"]}', '[{"op":"add","path":"/foo/-","value":["abc","def"]}]', '{"foo":["bar",["abc","def"]]}', 'A.16' );
	t.end();
});


// TESTS: EXCEPTIONS //

tape( 'RFC exceptions: the documented differences from the RFCs', function test( t ) {
	fails( t, '{"a":1}', '[{"op":"remove","path":""}]', 'INVALID_PATCH', 'the whole document cannot be removed' );
	fails( t, '{"constructor":"Ferrari"}', '[{"op":"test","path":"/constructor","value":"Ferrari"}]', 'INVALID_PATCH', 'a path cannot contain a forbidden key' );
	fails( t, '{"constructor":"Ferrari"}', '[{"op":"copy","from":"/constructor","path":"/a"}]', 'INVALID_PATCH', '`from` cannot contain a forbidden key' );
	fails( t, '{}', '[{"op":"add","path":"/a","value":' + '['.repeat( 1001 ) + ']'.repeat( 1001 ) + '}]', 'INVALID_PATCH', 'a value cannot be more than 1,000 levels deep' );
	t.end();
});
