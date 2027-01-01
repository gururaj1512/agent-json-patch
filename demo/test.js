'use strict';

/*
    Checks that the recorded answers, the pictures, the live page and the numbers in the README belong together.
*/

// MODULES //

var format = require( 'util' ).format;
var path = require( 'path' );
var tape = require( 'tape' );
var fs = require( 'fs' );
var approaches = require( './approaches.js' );
var summarize = require( './summarize.js' );
var REQUESTS = require( './requests.json' );
var RESULTS = require( './results.js' );
var STATE = require( './order.js' ).STATE;
var build = require( './build.js' );
var score = require( './score.js' );


// VARIABLES //

var README = fs.readFileSync( require.resolve( './../README.md' ), 'utf8' );
var ATOMIC_README = fs.readFileSync( require.resolve( './../packages/atomic-json-patch/README.md' ), 'utf8' );
var AGENT_README = fs.readFileSync( require.resolve( './../packages/agent-json-patch/README.md' ), 'utf8' );
var TITLES = {
	'rewrite': 'Write everything again',
	'patch': 'Plain JSON Patch',
	'agent': '**`agent-json-patch`**'
};


// TESTS //

tape( 'demo: every model answered every request with every approach', function test( t ) {
	RESULTS.forEach( checkModel );
	t.end();

	function checkModel( result ) {
		var actual = result.runs.map( getName ).sort();
		var expected = Object.keys( approaches ).flatMap( addRequests ).sort();
		t.deepEqual( actual, expected, result.model );
	}

	function getName( run ) {
		return run.approach + ': ' + run.request;
	}

	function addRequests( name ) {
		return REQUESTS.map( toName );

		function toName( request ) {
			return name + ': ' + request.text;
		}
	}
});

tape( 'demo: the recorded answers still give the recorded outcomes', function test( t ) {
	RESULTS.forEach( checkModel );
	t.end();

	function checkModel( result ) {
		t.deepEqual( result.runs.map( replay ), result.runs, result.model );
	}

	function replay( run ) {
		return {
			'approach': run.approach,
			'request': run.request,
			'outcome': score( run.approach, REQUESTS.find( isSame ), run.attempts ),
			'attempts': run.attempts.map( replayAttempt )
		};

		function isSame( request ) {
			return request.text === run.request;
		}

		function replayAttempt( attempt ) {
			var result = approaches[ run.approach ].run( STATE, attempt.reply );
			return Object.assign( {}, attempt, {
				'ok': result.ok,
				'feedback': result.feedback || ''
			});
		}
	}
});

tape( 'demo: the pictures and the live page are up to date', function test( t ) {
	Object.entries( build() ).forEach( checkFile );
	t.end();

	function checkFile( entry ) {
		t.ok( fs.readFileSync( entry[ 0 ], 'utf8' ) === entry[ 1 ], path.basename( entry[ 0 ] ) + ' is what `npm run demo:build` writes' );
	}
});

tape( 'demo: the live page works alone, with its styles and script inside', function test( t ) {
	var page = fs.readFileSync( require.resolve( './../docs/index.html' ), 'utf8' );
	t.ok( page.includes( fs.readFileSync( require.resolve( './page/style.css' ), 'utf8' ) ), 'has the styles' );
	t.ok( page.includes( fs.readFileSync( require.resolve( './page/main.js' ), 'utf8' ) ), 'has the script' );
	t.notOk( /<link|<script src|class="template"/.test( page ), 'needs no other file, and has no note of the template' );
	t.end();
});

tape( 'readme: the table has the numbers of the recorded answers', function test( t ) {
	var summary = summarize();

	Object.keys( TITLES ).forEach( checkRow );
	t.end();

	function checkRow( name ) {
		var total = summary[ name ].total;
		var row = '| ' + [ TITLES[ name ], total.correct + ' of ' + total.runs, total.nothing, total.wrong, total.forbidden, total.outputTokens ].join( ' | ' ) + ' |';
		t.ok( README.includes( '\n' + row + '\n' ), row );
		t.ok( AGENT_README.includes( '\n' + row + '\n' ), 'README of agent-json-patch: ' + row );
	}
});

tape( 'readme: the text has the numbers of the recorded answers', function test( t ) {
	var summary = summarize();

	check( 'a plain patch was correct in ', summary.patch.group.several, 'correct' );
	check( 'and `agent-json-patch` in ', summary.agent.group.several, 'correct' );
	check( 'the forbidden change was saved in ', summary.rewrite.group.forbidden, 'forbidden' );
	check( 'and in ', summary.patch.group.forbidden, 'forbidden' );
	check( 'With `agent-json-patch`, it was ', summary.agent.group.forbidden, 'forbidden' );
	t.ok( README.includes( 'about ' + Math.round( summary.rewrite.total.outputTokens / summary.agent.total.outputTokens ) + ' times less' ), 'has the number of tokens' );
	t.ok( README.includes( ( summary.agent.total.runs - summary.agent.total.correct ) + ' of the ' + summary.agent.total.runs + ' runs with `agent-json-patch` were not correct, and ' + ( summary.agent.model[ 'Granite 4.2 3B' ].runs - summary.agent.model[ 'Granite 4.2 3B' ].correct ) + ' of these' ), 'has the number of failed runs' );
	t.ok( README.includes( 'In ' + summary.agent.total.nothing + ' of the 8, nothing was saved. In the other ' + summary.agent.total.wrong + ',' ), 'has what happened in the failed runs' );
	t.end();

	function check( start, counts, outcome ) {
		var text = start + counts[ outcome ] + ' of ' + counts.runs;
		t.ok( README.includes( text ), text );
	}
});

tape( 'package readmes: the text has the numbers of the recorded answers', function test( t ) {
	var summary = summarize();
	var patch = summary.patch.total;
	var agent = summary.agent.total;

	check( AGENT_README, 'it was correct in ' + agent.correct + ' of ' + agent.runs + ' runs, and a plain JSON Patch in ' + patch.correct + ' of ' + patch.runs );
	check( ATOMIC_README, 'in ' + patch.runs + ' runs' );
	check( ATOMIC_README, patch.wrong + ' runs changed the wrong thing, and ' + patch.forbidden + ' changed something forbidden' );
	check( ATOMIC_README, 'With `agent-json-patch`, it was ' + agent.wrong + ' and ' + agent.forbidden );
	t.end();

	function check( readme, text ) {
		t.ok( readme.includes( text ), text );
	}
});

tape( 'package readmes: the prompt is the one which the models got', function test( t ) {
	var prompt = AGENT_README.match( /^```text\n([\s\S]*?)\n```$/m )[ 1 ];
	t.ok( approaches.agent.instructions.endsWith( '\n' + prompt ), 'is the end of the instructions' );
	t.end();
});

tape( 'readme: the code example prints what its comments show', function test( t ) {
	var code = README.match( /^```js\n([\s\S]*?)^```$/m )[ 1 ];
	var expected = Array.from( code.matchAll( /\/\/ => (.*)/g ) ).map( getText );
	var printed = [];
	var run = new Function( 'require', 'console', code );

	run( require, {
		'log': log
	});
	t.ok( expected.length > 0, 'has comments' );
	t.deepEqual( printed, expected, 'prints the same' );
	t.end();

	function getText( match ) {
		return match[ 1 ];
	}

	function log( value ) {
		printed.push( format( value ) );
	}
});

tape( 'readme: the answers and errors are recorded ones', function test( t ) {
	var attempts = RESULTS.flatMap( getRuns ).flatMap( getAttempts );
	var blocks = Array.from( README.matchAll( /^```(?:json|text)\n([\s\S]*?)\n```$/gm ) );

	t.ok( blocks.length > 0, 'has recorded answers' );
	blocks.forEach( checkBlock );
	t.end();

	function getRuns( result ) {
		return result.runs;
	}

	function getAttempts( run ) {
		return run.attempts;
	}

	function checkBlock( block ) {
		t.ok( attempts.some( isMatch ), block[ 1 ] );

		function isMatch( attempt ) {
			return attempt.reply === block[ 1 ] || attempt.feedback === block[ 1 ];
		}
	}
});

tape( 'readme: every picture exists in both versions', function test( t ) {
	var files = ( README + AGENT_README ).match( /docs\/images\/[\w-]+\.svg/g );

	files.forEach( checkFile );
	t.end();

	function checkFile( file ) {
		t.ok( fs.existsSync( require.resolve( './../' + file ) ), file );
	}
});
