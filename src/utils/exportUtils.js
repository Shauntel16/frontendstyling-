import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Document, Packer, Paragraph, Table, TableRow, TableCell, WidthType, AlignmentType, TextRun, HeadingLevel } from 'docx';

/**
 * Helper function to save file with location picker (if supported)
 */
const saveFileWithPicker = async (blob, defaultFileName, mimeType) => {
  // Check if File System Access API is supported (Chrome, Edge, Opera)
  if ('showSaveFilePicker' in window) {
    try {
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: defaultFileName,
        types: [{
          description: mimeType === 'application/pdf' ? 'PDF Document' : 
                       mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ? 'Word Document' :
                       'CSV File',
          accept: {
            [mimeType]: [`.${defaultFileName.split('.').pop()}`],
          },
        }],
      });
      
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    } catch (error) {
      // User cancelled the picker or error occurred
      if (error.name !== 'AbortError') {
        console.error('Error saving file:', error);
      }
      return false;
    }
  }
  
  // Fallback to standard download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = defaultFileName;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
};

/**
 * Export report data to PDF
 */
export const exportToPDF = async (reportData, reportParams, locationName) => {
  try {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let yPosition = 20;

    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Monthly Attendance Report', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;

    // Report Info
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
      'July', 'August', 'September', 'October', 'November', 'December'];
    doc.text(`Location: ${locationName}`, margin, yPosition);
    yPosition += 6;
    doc.text(`Period: ${monthNames[reportParams.month - 1]} ${reportParams.year}`, margin, yPosition);
    yPosition += 6;
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, margin, yPosition);
    yPosition += 15;

    // Summary Section
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary', margin, yPosition);
    yPosition += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const summary = reportData.summary || {};
    const summaryData = [
      ['Total Students', String(summary.total_students || 0)],
      ['Students Checked In', String(summary.students_checked_in || 0)],
      ['Students with Absences', String(summary.students_with_absences || 0)],
      ['Total Hours Worked', String(summary.total_hours_worked || 0)],
      ['Total Shifts Scheduled', String(summary.total_shifts_scheduled || 0)],
      ['Total Shifts Attended', String(summary.total_shifts_attended || 0)],
      ['Library Closures', String(summary.library_closures || 0)],
    ];

    autoTable(doc, {
      startY: yPosition,
      head: [['Metric', 'Value']],
      body: summaryData,
      theme: 'grid',
      headStyles: { fillColor: [66, 139, 202], textColor: 255, fontStyle: 'bold' },
      margin: { left: margin, right: margin },
    });

    yPosition = doc.lastAutoTable.finalY + 15;

    // Shortages & Alerts Section
    if (reportData.shortages && reportData.shortages.length > 0) {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Shortages & Alerts', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const shortagesData = reportData.shortages.map((shortage) => [
        String(shortage.type || 'N/A'),
        String(shortage.message || 'N/A'),
        String(shortage.severity || 'N/A'),
      ]);

      autoTable(doc, {
        startY: yPosition,
        head: [['Type', 'Message', 'Severity']],
        body: shortagesData,
        theme: 'grid',
        headStyles: { fillColor: [220, 53, 69], textColor: 255, fontStyle: 'bold' },
        margin: { left: margin, right: margin },
      });

      yPosition = doc.lastAutoTable.finalY + 15;
    }

    // Student Details Section
    if (reportData.students && reportData.students.length > 0) {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Student Details', margin, yPosition);
      yPosition += 8;

      const studentsData = reportData.students.map((student) => [
        String(student.name || 'N/A'),
        String(student.total_shifts || 0),
        String(student.attendance_records || 0),
        String(student.absences || 0),
        `${student.total_hours || 0} hrs`,
        String(student.attendance_rating || 'N/A'),
      ]);

      autoTable(doc, {
        startY: yPosition,
        head: [['Name', 'Total Shifts', 'Attended', 'Absences', 'Total Hours', 'Rating']],
        body: studentsData,
        theme: 'grid',
        headStyles: { fillColor: [40, 167, 69], textColor: 255, fontStyle: 'bold' },
        margin: { left: margin, right: margin },
        styles: { fontSize: 9 },
      });
    }

    // Footer
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text(
        `Page ${i} of ${totalPages}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }

    // Generate PDF blob
    const pdfBlob = doc.output('blob');
    const fileName = `Monthly_Report_${locationName}_${monthNames[reportParams.month - 1]}_${reportParams.year}.pdf`;
    
    // Save with file picker if supported, otherwise use standard download
    await saveFileWithPicker(pdfBlob, fileName, 'application/pdf');
  } catch (error) {
    console.error('Error exporting PDF:', error);
    throw new Error('Failed to export PDF. Please try again.');
  }
};

/**
 * Export report data to Word (DOCX)
 */
export const exportToWord = async (reportData, reportParams, locationName) => {
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'];

  const children = [];

  // Title
  children.push(
    new Paragraph({
      text: 'Monthly Attendance Report',
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    })
  );

  // Report Info
  children.push(
    new Paragraph({
      children: [
        new TextRun({ text: `Location: ${locationName}`, bold: true }),
      ],
      spacing: { after: 100 },
    })
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({ text: `Period: ${monthNames[reportParams.month - 1]} ${reportParams.year}` }),
      ],
      spacing: { after: 100 },
    })
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({ text: `Generated: ${new Date().toLocaleDateString()}` }),
      ],
      spacing: { after: 300 },
    })
  );

  // Summary Section
  children.push(
    new Paragraph({
      text: 'Summary',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    })
  );

  const summary = reportData.summary || {};
  const summaryRows = [
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Metric')] }),
        new TableCell({ children: [new Paragraph('Value')] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Total Students')] }),
        new TableCell({ children: [new Paragraph(String(summary.total_students || 0))] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Students Checked In')] }),
        new TableCell({ children: [new Paragraph(String(summary.students_checked_in || 0))] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Students with Absences')] }),
        new TableCell({ children: [new Paragraph(String(summary.students_with_absences || 0))] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Total Hours Worked')] }),
        new TableCell({ children: [new Paragraph(String(summary.total_hours_worked || 0))] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Total Shifts Scheduled')] }),
        new TableCell({ children: [new Paragraph(String(summary.total_shifts_scheduled || 0))] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Total Shifts Attended')] }),
        new TableCell({ children: [new Paragraph(String(summary.total_shifts_attended || 0))] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Library Closures')] }),
        new TableCell({ children: [new Paragraph(String(summary.library_closures || 0))] }),
      ],
    }),
  ];

  children.push(
    new Table({
      rows: summaryRows,
      width: { size: 100, type: WidthType.PERCENTAGE },
      margins: { top: 100, bottom: 100, left: 100, right: 100 },
    })
  );

  children.push(new Paragraph({ text: '', spacing: { after: 300 } }));

  // Shortages & Alerts Section
  if (reportData.shortages && reportData.shortages.length > 0) {
    children.push(
      new Paragraph({
        text: 'Shortages & Alerts',
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
      })
    );

    const shortageRows = [
      new TableRow({
        children: [
          new TableCell({ children: [new Paragraph('Type')] }),
          new TableCell({ children: [new Paragraph('Message')] }),
          new TableCell({ children: [new Paragraph('Severity')] }),
        ],
      }),
      ...reportData.shortages.map((shortage) =>
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(shortage.type || 'N/A')] }),
            new TableCell({ children: [new Paragraph(shortage.message || 'N/A')] }),
            new TableCell({ children: [new Paragraph(shortage.severity || 'N/A')] }),
          ],
        })
      ),
    ];

    children.push(
      new Table({
        rows: shortageRows,
        width: { size: 100, type: WidthType.PERCENTAGE },
        margins: { top: 100, bottom: 100, left: 100, right: 100 },
      })
    );

    children.push(new Paragraph({ text: '', spacing: { after: 300 } }));
  }

  // Student Details Section
  if (reportData.students && reportData.students.length > 0) {
    children.push(
      new Paragraph({
        text: 'Student Details',
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
      })
    );

    const studentRows = [
      new TableRow({
        children: [
          new TableCell({ children: [new Paragraph('Name')] }),
          new TableCell({ children: [new Paragraph('Total Shifts')] }),
          new TableCell({ children: [new Paragraph('Attended')] }),
          new TableCell({ children: [new Paragraph('Absences')] }),
          new TableCell({ children: [new Paragraph('Total Hours')] }),
          new TableCell({ children: [new Paragraph('Rating')] }),
        ],
      }),
      ...reportData.students.map((student) =>
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(student.name || 'N/A')] }),
            new TableCell({ children: [new Paragraph(String(student.total_shifts || 0))] }),
            new TableCell({ children: [new Paragraph(String(student.attendance_records || 0))] }),
            new TableCell({ children: [new Paragraph(String(student.absences || 0))] }),
            new TableCell({ children: [new Paragraph(`${student.total_hours || 0} hrs`)] }),
            new TableCell({ children: [new Paragraph(student.attendance_rating || 'N/A')] }),
          ],
        })
      ),
    ];

    children.push(
      new Table({
        rows: studentRows,
        width: { size: 100, type: WidthType.PERCENTAGE },
        margins: { top: 100, bottom: 100, left: 100, right: 100 },
      })
    );
  }

  // Create document
  const doc = new Document({
    sections: [
      {
        children,
      },
    ],
  });

  // Generate and download
  const blob = await Packer.toBlob(doc);
  const fileName = `Monthly_Report_${locationName}_${monthNames[reportParams.month - 1]}_${reportParams.year}.docx`;
  
  // Save with file picker if supported, otherwise use standard download
  await saveFileWithPicker(blob, fileName, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
};

/**
 * Export report data to CSV
 */
export const exportToCSV = async (reportData, reportParams, locationName) => {
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'];
  
  let csvContent = '';

  // Header
  csvContent += `Monthly Attendance Report\n`;
  csvContent += `Location: ${locationName}\n`;
  csvContent += `Period: ${monthNames[reportParams.month - 1]} ${reportParams.year}\n`;
  csvContent += `Generated: ${new Date().toLocaleDateString()}\n\n`;

  // Summary Section
  csvContent += 'SUMMARY\n';
  csvContent += 'Metric,Value\n';
  const summary = reportData.summary || {};
  csvContent += `Total Students,${summary.total_students || 0}\n`;
  csvContent += `Students Checked In,${summary.students_checked_in || 0}\n`;
  csvContent += `Students with Absences,${summary.students_with_absences || 0}\n`;
  csvContent += `Total Hours Worked,${summary.total_hours_worked || 0}\n`;
  csvContent += `Total Shifts Scheduled,${summary.total_shifts_scheduled || 0}\n`;
  csvContent += `Total Shifts Attended,${summary.total_shifts_attended || 0}\n`;
  csvContent += `Library Closures,${summary.library_closures || 0}\n\n`;

  // Shortages & Alerts Section
  if (reportData.shortages && reportData.shortages.length > 0) {
    csvContent += 'SHORTAGES & ALERTS\n';
    csvContent += 'Type,Message,Severity\n';
    reportData.shortages.forEach((shortage) => {
      csvContent += `"${shortage.type || 'N/A'}","${shortage.message || 'N/A'}","${shortage.severity || 'N/A'}"\n`;
    });
    csvContent += '\n';
  }

  // Student Details Section
  if (reportData.students && reportData.students.length > 0) {
    csvContent += 'STUDENT DETAILS\n';
    csvContent += 'Name,Total Shifts,Attended,Absences,Total Hours,Rating\n';
    reportData.students.forEach((student) => {
      csvContent += `"${student.name || 'N/A'}",${student.total_shifts || 0},${student.attendance_records || 0},${student.absences || 0},"${student.total_hours || 0} hrs","${student.attendance_rating || 'N/A'}"\n`;
    });
  }

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = `Monthly_Report_${locationName}_${monthNames[reportParams.month - 1]}_${reportParams.year}.csv`;
  
  // Save with file picker if supported, otherwise use standard download
  await saveFileWithPicker(blob, fileName, 'text/csv');
};

