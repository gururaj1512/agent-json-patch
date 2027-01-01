'use strict';

/*
    Checks `safeApply` with the examples of RFC 6902, appendix A, if everything is allowed and no list has IDs.
    States and patches are written as JSON text, as in the RFC. Every rule of the RFC is tested in `atomic-json-patch`.
*/

// MODULES //

var tape = require( 'tape' );
var safeApply = require( './../lib' ).safeApply;


// VARIABLES //

var OPTIONS = {
	'read': [ '' ],
	'write': [ '' ]
};


// FUNCTIONS //

/**
* Checks that a patch gives the expected state, and that its undo patch gives the old one.
*
* @private
* @param {Object} t - test object
* @param {string} state - JSON text of the state
* @param {string} patch - JSON text of the patch
* @param {string} expected - JSON text of the expected state
* @param {string} message - test message
*/
function passes( t, state, patch, expected, message ) {
	var result = safeApply( JSON.parse( state ), JSON.parse( patch ), OPTIONS );
	t.deepEqual( result.state, JSON.parse( expected ), message );
	t.deepEqual( safeApply( result.state, result.undo, OPTIONS ).state, JSON.parse( state ), message + ': can be undone' );
}

/**
* Checks that a patch fails.
*
* @private
* @param {Object} t - test object
* @param {string} state - JSON text of the state
* @param {string} patch - JSON text of the patch
* @param {string} code - expected error code
* @param {string} message - test message
*/
function fails( t, state, patch, code, message ) {
	var result = safeApply( JSON.parse( state ), JSON.parse( patch ), OPTIONS );
	t.strictEqual( result.ok, false, message );
	t.strictEqual( result.errors[ 0 ].code, code, message + ': returns expected code' );
}


// TESTS //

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

	// A.13 has two `op` fields. `JSON.parse` keeps the last one, which is `remove`, so `safeApply` cannot see the first:
	fails( t, '{"foo":"bar"}', '[{"op":"add","path":"/baz","value":"qux","op":"remove"}]', 'NOT_FOUND', 'A.13' );

	passes( t, '{"/":9,"~1":10}', '[{"op":"test","path":"/~01","value":10}]', '{"/":9,"~1":10}', 'A.14' );
	fails( t, '{"/":9,"~1":10}', '[{"op":"test","path":"/~01","value":"10"}]', 'TEST_FAILED', 'A.15' );
	passes( t, '{"foo":["bar"]}', '[{"op":"add","path":"/foo/-","value":["abc","def"]}]', '{"foo":["bar",["abc","def"]]}', 'A.16' );
	t.end();
});
